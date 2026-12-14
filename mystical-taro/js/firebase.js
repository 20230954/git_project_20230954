// Firebase 공통 설정 (로그인·회원가입·게시판에서 함께 사용)
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDezvJ6T95gXXqCr4mmXsUBsuM3gDYgZAw",
  authDomain: "test-491d8.firebaseapp.com",
  projectId: "test-491d8",
  storageBucket: "test-491d8.firebasestorage.app",
  messagingSenderId: "483481264087",
  appId: "1:483481264087:web:18001cbe4a320c355b7592",
  measurementId: "G-0T2SKBE5LW"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// 기존 스크립트 호환용: 이름과 이메일만 저장 (비밀번호는 저장하지 않음)
onAuthStateChanged(auth, user => {
  if (user) localStorage.setItem('tarot_logged_in', JSON.stringify({ name: user.displayName || user.email, email: user.email }));
  else localStorage.removeItem('tarot_logged_in');
});

export function errorMessage(e) {
  const map = {
    'auth/email-already-in-use': '이미 가입된 이메일입니다.',
    'auth/invalid-email': '이메일 형식이 올바르지 않습니다.',
    'auth/weak-password': '비밀번호는 6자 이상이어야 합니다.',
    'auth/invalid-credential': '아이디 또는 비밀번호가 일치하지 않습니다.',
    'auth/too-many-requests': '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.',
    'auth/operation-not-allowed': 'Firebase 콘솔에서 이메일/비밀번호 로그인을 켜 주세요.',
    'auth/unauthorized-domain': 'Firebase 콘솔의 승인된 도메인에 현재 주소를 추가해 주세요.',
    'auth/network-request-failed': '네트워크 연결을 확인해 주세요.',
    'permission-denied': '권한이 없습니다. Firestore 보안 규칙을 확인해 주세요.'
  };
  return map[e.code] || `오류가 발생했습니다. (${e.code || e.message})`;
}