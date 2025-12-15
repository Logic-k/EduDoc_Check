import { DocumentTypeDefinition } from './types';

// The hardcoded main title for the final report
export const MAIN_REPORT_TITLE = "2025학년도 교육공무원 근무평정 관련 자료 제출";

// The ordered list of documents expected in the PDF
export const EXPECTED_DOCUMENTS: DocumentTypeDefinition[] = [
  { id: 'cover', name: '공문 표지', category: '표지', required: true },
  { id: 'rating_scale', name: '교사 근무성적평정표', category: '평정표', required: true },
  { id: 'qualitative', name: '정성(定性)평가 방법에 따른 교사 다면평가표', category: '다면평가표', required: true },
  { id: 'quantitative', name: '정량(定量)평가 방법에 따른 교사 다면평가표', category: '다면평가표', required: true },
  { id: 'multi_sum', name: '교사 다면평가 합산표', category: '합산표', required: true },
  { id: 'rating_multi_sum', name: '교사근무성적평정 및 다면평가 합산표', category: '합산표', required: true },
  { id: 'summary_teacher', name: '근무성적총괄표(교사)', category: '총괄표', required: true },
  { id: 'distribution', name: '근무성적 평정 분포상황표(교사)', category: '분포상황표', required: true },
  { id: 'exception', name: '근무성적평정의 예외 대상자 명단', category: '예외명단', required: false },
];

export const UNKNOWN_DOC_TYPE = "기타/알수없음";