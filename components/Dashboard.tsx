import React from 'react';
import { SchoolAnalysisReport } from '../types';
import { EXPECTED_DOCUMENTS, MAIN_REPORT_TITLE } from '../constants';

interface DashboardProps {
  report: SchoolAnalysisReport;
  onBack: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ report, onBack }) => {
  const { summary, missingDocuments } = report;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 animate-[fadeIn_0.5s_ease-out]">
      
      {/* Header Section */}
      <div className="bg-white rounded-xl shadow-md border-t-4 border-brand-600 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{report.schoolName} 상세 검토 결과</h1>
          <p className="text-gray-500 mt-1">{MAIN_REPORT_TITLE}</p>
        </div>
        <div className="flex gap-3">
            <button
              onClick={onBack}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium text-sm flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              목록으로
            </button>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 font-medium text-sm flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
              현재 화면 인쇄
            </button>
        </div>
      </div>

      {/* Alert Section for Missing Documents */}
      {missingDocuments.length > 0 ? (
        <div className="bg-red-50 border-l-4 border-red-500 p-5 rounded-r-lg shadow-sm">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="ml-3 w-full">
              <h3 className="text-lg leading-6 font-bold text-red-800">
                누락된 서류가 {missingDocuments.length}건 발견되었습니다
              </h3>
              <div className="mt-2 text-sm text-red-700 bg-white p-3 rounded border border-red-100">
                <ul className="list-disc pl-5 space-y-1">
                  {missingDocuments.map((doc, idx) => (
                    <li key={idx} className="font-semibold">{doc}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-green-50 border-l-4 border-green-500 p-5 rounded-r-lg shadow-sm">
          <div className="flex items-center">
            <div className="flex-shrink-0">
               <svg className="h-6 w-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            </div>
            <div className="ml-3">
              <h3 className="text-lg leading-6 font-bold text-green-800">
                모든 필수 서류가 확인되었습니다.
              </h3>
            </div>
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-200">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider w-1/4">
                  서류 구분
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider w-1/2">
                  서류명
                </th>
                <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider w-1/6">
                  제출 여부
                </th>
                <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider w-1/6">
                  페이지 수
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {EXPECTED_DOCUMENTS.map((doc, idx) => {
                const count = summary[doc.name] || 0;
                const isMissing = doc.required && count === 0;
                
                return (
                  <tr key={doc.id} className={isMissing ? "bg-red-50/50" : "hover:bg-gray-50"}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {doc.category}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {doc.name}
                      {doc.required && <span className="ml-2 text-xs text-red-500 font-semibold">*필수</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                       {count > 0 ? (
                         <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                           확인됨
                         </span>
                       ) : (
                         <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${doc.required ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                           {doc.required ? '누락' : '해당없음'}
                         </span>
                       )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center font-mono font-bold text-gray-600">
                      {count}
                    </td>
                  </tr>
                );
              })}
               {/* Show 'Other' documents if any */}
               {summary['기타/알수없음'] && summary['기타/알수없음'] > 0 && (
                  <tr className="bg-yellow-50/30">
                     <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-500">기타</td>
                     <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">분류되지 않은 문서</td>
                     <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          검토 필요
                        </span>
                     </td>
                     <td className="px-6 py-4 whitespace-nowrap text-sm text-center font-mono font-bold text-gray-600">
                        {summary['기타/알수없음']}
                     </td>
                  </tr>
               )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Page by Page Detail (Optional / Collapsible) */}
      <details className="group bg-white rounded-xl shadow-sm border border-gray-200">
        <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50">
          <h2 className="text-lg font-bold text-gray-700">페이지별 분석 상세 결과</h2>
          <svg className="w-5 h-5 text-gray-500 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
        </summary>
        <div className="p-4 border-t border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {report.results.map((page) => (
              <div key={page.pageNumber} className="border rounded-lg p-3 text-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-brand-600">Page {page.pageNumber}</span>
                  <span className={`text-xs px-2 py-1 rounded-full ${page.detectedType === "기타/알수없음" ? "bg-yellow-100 text-yellow-800" : "bg-blue-100 text-blue-800"}`}>
                    {page.detectedType}
                  </span>
                </div>
                <div className="text-xs text-gray-500 truncate" title={page.originalHeader}>
                   AI 인식 텍스트: "{page.originalHeader.substring(0, 30)}{page.originalHeader.length > 30 ? '...' : ''}"
                </div>
              </div>
            ))}
          </div>
        </div>
      </details>
      
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};