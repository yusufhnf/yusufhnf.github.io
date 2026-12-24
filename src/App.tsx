import { HashRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import { PrivacyPolicyDetailPage, PrivacyPolicyListPage } from './components/PrivacyPolicyPages';
import Desktop from './os/Desktop';
import './App.css';

const App = () => (
  <Router>
    <Routes>
      {/* App stores link to these, so they stay plain pages without the boot screen. */}
      <Route path="/privacy-policy" element={<PrivacyPolicyListPage />} />
      <Route path="/privacy-policy/:slug" element={<PrivacyPolicyDetailPage />} />
      <Route path="/" element={<Desktop />} />
      <Route path="/projects" element={<Desktop />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Router>
);

export default App;
