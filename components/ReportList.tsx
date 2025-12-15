import React from 'react';
import { SchoolAnalysisReport } from '../types';
import { MAIN_REPORT_TITLE } from '../constants';

interface ReportListProps {
  reports: SchoolAnalysisReport[];
  onAddSchool: () => void;
  onViewDetail: (index: number) => void;
  onExportExcel: () => void;
  onDetailedExport: () => void; // New prop
}

export const ReportList: React.FC<ReportListProps> = ({ 
  reports, 
  onAddSchool, 
  onViewDetail,
  onExportExcel,
  onDetailedExport
}) => {
  return (
    <div className="w-full max-w-7xl mx-auto space-y-8 animate-[fadeIn_0.5s_ease-out]">
      {/* Header Section */}
      <div className="bg-white rounded-xl shadow-md border-t-4 border-brand-600 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{MAIN_REPORT_TITLE}</h1>
          <p className="text-gray-500 mt-1">총 <span className="text-brand-700 font-bold">{reports.length}</span>개 학교 검토 완료</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={onAddSchool}
            className="px-4 py-2 bg-white border border-brand-600 text-brand-600 rounded-lg hover:bg-brand-50 font-medium text-sm flex items-center shadow-sm"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            다른 학교 추가
          </button>
          <div className="flex gap-2">
            <button
                onClick={onExportExcel}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium text-sm flex items-center shadow-sm"
            >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                요약 엑셀 저장
            </button>
            <button
                onClick={onDetailedExport}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm flex items-center shadow-sm"
                title="시간이 다소 소요될 수 있습니다."
            >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                상세 데이터 추출 및 엑셀 저장
            </button>
          </div>
        </div>
      </div>

      {/* List Table */}
      <div className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-200">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider w-16">
                  연번
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                  학교명
                </th>
                <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                  상태
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                  누락 서류 정보
                </th>
                <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider w-24">
                  관리
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {reports.map((report, idx) => {
                const isComplete = report.missingDocuments.length === 0;
                return (
                  <tr key={idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                      {idx + 1}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      {report.schoolName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {isComplete ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          완료
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          누락 {report.missingDocuments.length}건
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {isComplete ? (
                        <span className="text-gray-400">-</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {report.missingDocuments.map((doc, i) => (
                            <span key={i} className="inline-block bg-red-50 text-red-700 text-xs px-2 py-1 rounded border border-red-100">
                              {doc}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <button
                        onClick={() => onViewDetail(idx)}
                        className="text-brand-600 hover:text-brand-900 font-semibold"
                      >
                        상세보기
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};