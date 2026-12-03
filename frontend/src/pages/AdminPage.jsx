import React, { useEffect, useState } from 'react';
import { getAdminDashboard } from '../services/api.js';
import './AdminPage.css';

export default function AdminPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    getAdminDashboard().then(value => { if (active) setData(value); })
      .catch(reason => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [attempt]);
  return <main className="admin-page" lang="ar" dir="rtl">
    <h1>لوحة الإدارة</h1>
    {error ? <div role="alert"><p>{error}</p><button className="outline-button" onClick={() => setAttempt(value => value + 1)}>إعادة المحاولة</button><p><a href="#home">العودة إلى الرئيسية</a></p></div>
      : !data ? <p role="status">جارٍ التحقق من الصلاحيات وتحميل البيانات…</p>
        : <><section className="admin-count"><h2>عدد المستخدمين</h2><strong>{data.totalUsers}</strong><p>جميع الحسابات المسجّلة، بما فيها حسابات المشرفين.</p></section>
          <section className="admin-users"><h2>البريد الإلكتروني للمستخدمين</h2><ul>{data.users.map(user => <li key={user.id}><span dir="ltr">{user.email}</span></li>)}</ul></section></>}
  </main>;
}
