import React, { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { AnalysisStatusDisplay } from './components/AnalysisStatus';
import { Dashboard } from './components/Dashboard';
import { ReportList } from './components/ReportList';
import { loadPdfAndExtractImages } from './services/pdfService';
import { analyzeDocumentPage, extractDataFromPage } from './services/geminiService';
import { exportReportsToExcel, exportDetailedDataToExcel } from './services/excelService';
import { 
  AnalysisStatus, 
  ProcessingState, 
  SchoolAnalysisReport, 
  PageAnalysisResult 
} from './types';
import { EXPECTED_DOCUMENTS, UNKNOWN_DOC_TYPE } from './constants';

type AppView = 'UPLOAD' | 'LIST' | 'DETAIL';

// Free Tier Limit: 15 Requests Per Minute.
// To be absolutely safe and avoid 429 errors, we use a 10-second delay between requests.
// This limits us to 6 requests per minute.
const SAFE_DELAY_MS = 10000;
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const App: React.FC = () => {
  const [reports, setReports] = useState<SchoolAnalysisReport[]>([]);
  const [currentView, setCurrentView] = useState<AppView>('UPLOAD');
  const [selectedReportIndex, setSelectedReportIndex] = useState<number | null>(null);

  const [processingState, setProcessingState] = useState<ProcessingState>({
    status: AnalysisStatus.IDLE,
    progress: 0,
  });

  const handleStartAnalysis = async (file: File, schoolName: string) => {
    setProcessingState({
      status: AnalysisStatus.LOADING_PDF,
      progress: 0,
      currentTask: 'PDF를 이미지로 변환 중...',
    });

    try {
      // 1. Extract Images from PDF
      const images = await loadPdfAndExtractImages(file, (current, total) => {
        // Progress for PDF loading (0-30%)
        const percentage = Math.round((current / total) * 30);
        setProcessingState(prev => ({ ...prev, progress: percentage }));
      });

      // 2. Analyze each image with Gemini
      const results: PageAnalysisResult[] = [];
      const totalImages = images.length;
      
      setProcessingState({
        status: AnalysisStatus.ANALYZING,
        progress: 30,
        currentTask: `총 ${totalImages}페이지 분석 시작...`,
      });

      for (let i = 0; i < totalImages; i++) {
        const image = images[i];
        
        // Update progress (30-95%)
        const currentProgress = 30 + Math.round(((i) / totalImages) * 65);
        setProcessingState(prev => ({
          ...prev,
          progress: currentProgress,
          currentTask: `AI 분석 중... (${i + 1}/${totalImages} 페이지) - 무료 플랜 속도 제한(10초 대기)`
        }));

        // Rate limit throttle: Wait 10 seconds between requests
        if (i > 0) await delay(SAFE_DELAY_MS); 

        const analysis = await analyzeDocumentPage(image);
        
        results.push({
          pageNumber: i + 1,
          ...analysis,
          confidence: 1, 
          imageUrl: image // Store image locally for deep extraction later if needed
        });
      }

      // 3. Aggregate Results
      setProcessingState(prev => ({ 
        ...prev, 
        progress: 98, 
        currentTask: '결과 집계 중...' 
      }));

      const summary: Record<string, number> = {};
      results.forEach(r => {
        if (r.detectedType) {
            summary[r.detectedType] = (summary[r.detectedType] || 0) + 1;
        }
      });

      // Find missing required documents
      const missingDocuments = EXPECTED_DOCUMENTS
        .filter(doc => doc.required && !summary[doc.name])
        .map(doc => doc.name);

      const finalReport: SchoolAnalysisReport = {
        schoolName,
        results,
        summary,
        missingDocuments
      };

      // Update global reports list
      setReports(prev => [...prev, finalReport]);
      
      // Reset processing state and go to List view
      setProcessingState({
        status: AnalysisStatus.IDLE,
        progress: 0,
      });
      setCurrentView('LIST');

    } catch (e: any) {
      console.error(e);
      setProcessingState({
        status: AnalysisStatus.ERROR,
        progress: 0,
        error: e.message || "문서 처리 중 오류가 발생했습니다."
      });
    }
  };

  const handleRetry = () => {
    setProcessingState({
      status: AnalysisStatus.IDLE,
      progress: 0
    });
  };

  // Detailed Export Handler
  const handleDetailedExport = async () => {
    // Check if there are reports
    if (reports.length === 0) return;

    setProcessingState({
      status: AnalysisStatus.EXTRACTING_DATA,
      progress: 0,
      currentTask: '데이터 상세 추출 준비 중...'
    });

    try {
      // We need to iterate over all reports and all pages.
      // If a page is valid AND has not been extracted yet, we call the API.
      // We need to copy the reports state to mutate it.
      const updatedReports = [...reports];
      
      // Flatten all tasks to calculate progress
      let totalTasks = 0;
      const tasks: { reportIdx: number; pageIdx: number; image: string; type: string }[] = [];

      updatedReports.forEach((report, rIdx) => {
        report.results.forEach((page, pIdx) => {
          if (
            page.detectedType && 
            page.detectedType !== UNKNOWN_DOC_TYPE && 
            page.detectedType !== "Unknown" &&
            !page.extractedData &&
            page.imageUrl // We need the image to extract
          ) {
            tasks.push({ reportIdx: rIdx, pageIdx: pIdx, image: page.imageUrl, type: page.detectedType });
          }
        });
      });

      totalTasks = tasks.length;

      if (totalTasks === 0) {
        // Nothing to extract (maybe already done), just export
        exportDetailedDataToExcel(updatedReports);
        setProcessingState({ status: AnalysisStatus.IDLE, progress: 0 });
        return;
      }

      // Execute Extraction
      for (let i = 0; i < totalTasks; i++) {
        const task = tasks[i];
        const progress = Math.round(((i) / totalTasks) * 100);
        
        setProcessingState({
          status: AnalysisStatus.EXTRACTING_DATA,
          progress,
          currentTask: `데이터 추출 중... (${i + 1}/${totalTasks}) - 무료 플랜 속도 제한(10초 대기)`
        });

        // Rate limit throttle: Wait 10 seconds between requests
        if (i > 0) await delay(SAFE_DELAY_MS);

        // Call Gemini
        const data = await extractDataFromPage(task.image, task.type);
        
        // Update the specific page in the specific report
        updatedReports[task.reportIdx].results[task.pageIdx].extractedData = data;
      }

      // All done, update state and export
      setReports(updatedReports);
      exportDetailedDataToExcel(updatedReports);
      
      setProcessingState({
        status: AnalysisStatus.IDLE,
        progress: 0
      });

    } catch (e: any) {
       console.error(e);
       setProcessingState({
        status: AnalysisStatus.ERROR,
        progress: 0,
        error: e.message || "데이터 추출 중 오류가 발생했습니다."
      });
    }
  };

  // Navigation Handlers
  const handleAddSchool = () => {
    setCurrentView('UPLOAD');
  };

  const handleViewDetail = (index: number) => {
    setSelectedReportIndex(index);
    setCurrentView('DETAIL');
  };

  const handleBackToList = () => {
    setSelectedReportIndex(null);
    setCurrentView('LIST');
  };

  const handleExportExcel = () => {
    if (reports.length > 0) {
      exportReportsToExcel(reports);
    }
  };

  // UI Render Helpers
  const isProcessing = processingState.status !== AnalysisStatus.IDLE;
  
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 font-sans">
      {/* Top Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex cursor-pointer" onClick={() => reports.length > 0 && setCurrentView('LIST')}>
              <div className="flex-shrink-0 flex items-center">
                <div className="bg-brand-600 w-8 h-8 rounded-lg flex items-center justify-center mr-3">
                   <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                </div>
                <span className="font-bold text-xl tracking-tight text-gray-800">EduDoc Check</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
               <span className="text-xs font-semibold px-2 py-1 bg-brand-50 text-brand-700 rounded border border-brand-200">2025학년도 Ver</span>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        
        {/* State: Processing (Loading) or Error */}
        {isProcessing && (
           <AnalysisStatusDisplay 
            status={processingState.status} 
            progress={processingState.progress} 
            currentTask={processingState.currentTask}
            error={processingState.error}
            onReset={handleRetry}
          />
        )}

        {/* State: Idle / Content */}
        {!isProcessing && (
          <>
            {currentView === 'UPLOAD' && (
              <div className="animate-[fadeIn_0.5s_ease-out]">
                 <div className="text-center mb-10">
                    <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl md:text-6xl mb-4">
                      <span className="block text-brand-600">누락된 서류</span>를<br/>한눈에 확인하세요
                    </h1>
                    <p className="mt-3 max-w-md mx-auto text-base text-gray-500 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
                      스캔된 PDF 파일을 업로드하면 AI가 자동으로 문서를 분류하고<br className="hidden md:inline"/> 필수 서류의 누락 여부를 알려줍니다.
                    </p>
                 </div>
                 <FileUpload 
                  onStart={handleStartAnalysis} 
                  disabled={false} 
                 />
                 {reports.length > 0 && (
                   <div className="text-center mt-6">
                     <button onClick={handleBackToList} className="text-brand-600 hover:text-brand-800 underline font-medium">
                       목록으로 돌아가기
                     </button>
                   </div>
                 )}
              </div>
            )}

            {currentView === 'LIST' && (
              <ReportList 
                reports={reports}
                onAddSchool={handleAddSchool}
                onViewDetail={handleViewDetail}
                onExportExcel={handleExportExcel}
                onDetailedExport={handleDetailedExport}
              />
            )}

            {currentView === 'DETAIL' && selectedReportIndex !== null && (
              <Dashboard 
                report={reports[selectedReportIndex]} 
                onBack={handleBackToList} 
              />
            )}
          </>
        )}

      </main>

      <footer className="mt-20 border-t border-gray-200 py-8 bg-white">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-gray-400 text-sm">
            © 2025 EduDoc Check System. Powered by Gemini 2.5 Flash.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;