import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar.jsx";
import Footer from "../components/Footer/Footer.jsx";
import BackToTop from "../components/BackToTop/BackToTop.jsx";
import Assistant from "../components/Assistant/Assistant.jsx";
import CompareBar from "../components/CompareBar/CompareBar.jsx";

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <Footer />
      <BackToTop />
      <CompareBar />
      <Assistant />
    </div>
  );
}
