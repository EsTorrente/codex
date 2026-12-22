import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import Sanctuary from './pages/Sanctuary';
import { Archives, Grimoire, Library, Quests } from './pages/Sections';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Sanctuary />} />
        <Route path="quests" element={<Quests />} />
        <Route path="library" element={<Library />} />
        <Route path="archives" element={<Archives />} />
        <Route path="grimoire" element={<Grimoire />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
