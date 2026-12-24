import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import Sanctuary from './pages/Sanctuary';
import Quests from './pages/Quests';
import Archives from './pages/Archives';
import RecordPage from './pages/Record';
import Calendar from './pages/Calendar';
import Library from './pages/Library';
import BookPage from './pages/Book';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Sanctuary />} />
        <Route path="quests" element={<Quests />} />
        <Route path="library" element={<Library />} />
        <Route path="library/:id" element={<BookPage />} />
        <Route path="archives" element={<Archives />} />
        <Route path="archives/:id" element={<RecordPage />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
