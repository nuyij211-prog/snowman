// Firebase 웹 설정값. 공개되어도 괜찮으며, 접근 제한은 firestore.rules 가 맡습니다.
// null 로 바꾸면 연습 모드(올린 작품이 이 기기에만 보임)가 됩니다.
export const firebase={
  apiKey:'AIzaSyCiNXvwgDG-CFLiXeQ8PwAlJ4oCnqDfQ2Y',
  authDomain:'snowman-hall.firebaseapp.com',
  projectId:'snowman-hall',
  appId:'1:862727539378:web:6b1375ad5e399cf7ef17ab'
};
export const HIDE_AT=3;      // 신고가 이만큼 쌓이면 목록에서 숨김
