import React from 'react';
import { AnalysisStatus } from '../types';

interface AnalysisStatusProps {
  status: AnalysisStatus;
  progress: number;
  currentTask?: string;
  error?: string;
  onReset: () => void;
}

export const AnalysisStatusDisplay: React.FC<AnalysisStatusProps> = ({ 
  status, 
  progress, 
  currentTask, 
  error,
  onReset 
}) => {
  if (status === AnalysisStatus.IDLE) return null;

  if (status === AnalysisStatus.ERROR) {
    return (
      <div className="w-full max-w-2xl mx-auto p-4 bg-red-50 border border-red-200 rounded-lg text-center my-6">
        <svg className="w-12 h-12 text-red-500 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <h3 className="text-lg font-bold text-red-800 mb-2">오류 발생</h3>
        <p className="text-red-600 mb-4">{error || "알 수 없는 오류가 발생했습니다."}</p>
        <button 
          onClick={onReset}
          className="bg-white text-red-600 border border-red-300 font-medium py-2 px-6 rounded-md hover:bg-red-50 transition-colors"
        >
          다시 시도
        </button>
      </div>
    );
  }

  // Determine Title based on status
  let title = "처리 중...";
  if (status === AnalysisStatus.LOADING_PDF) title = "PDF 파일 읽는 중...";
  if (status === AnalysisStatus.ANALYZING) title = "AI 서류 분류 중...";
  if (status === AnalysisStatus.EXTRACTING_DATA) title = "AI 데이터 상세 추출 중...";

  // Loading States
  return (
    <div className="w-full max-w-2xl mx-auto my-8">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-brand-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-brand-900">
            {title}
          </h3>
          <span className="text-sm font-bold text-brand-600">{Math.round(progress)}%</span>
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-2.5 mb-4 overflow-hidden">
          <div 
            className="bg-brand-600 h-2.5 rounded-full transition-all duration-300 ease-out relative"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute inset-0 bg-white opacity-20 animate-[shimmer_2s_infinite]"></div>
          </div>
        </div>
        
        <p className="text-sm text-gray-500 flex items-center animate-pulse">
           <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
           </svg>
           {currentTask || "잠시만 기다려주세요..."}
        </p>
      </div>
      
      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};