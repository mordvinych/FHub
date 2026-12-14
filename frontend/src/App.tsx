import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { InteractiveCursor } from './components/InteractiveCursor';
import { Layout } from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthPage } from './pages/AuthPage';
import { CabinetPage } from './pages/CabinetPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { GlossaryPage } from './pages/GlossaryPage';
import { HomePage } from './pages/HomePage';
import { InvestPage } from './pages/InvestPage';
import { LearnPage } from './pages/LearnPage';
import { PricingPage } from './pages/PricingPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <InteractiveCursor />
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/invest" element={<InvestPage />} />
              <Route path="/calculator" element={<CalculatorPage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/glossary" element={<GlossaryPage />} />
              <Route path="/login" element={<AuthPage />} />
              <Route path="/register" element={<AuthPage />} />
              <Route path="/cabinet" element={<CabinetPage />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
