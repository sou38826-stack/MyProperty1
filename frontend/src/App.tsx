import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Listings from "./pages/Listings";
import Property from "./pages/Property";
import Login from "./pages/Login";
import Header from "./components/Header";
import Footer from "./components/Footer";
import "./styles/globals.css";
import { SignupForm } from "./components";
import AdminLogin from "./components/AdminLogin";
import Profile from "./components/Profile";
import AddPropertyForm from "./components/AddPropertyForm";
import PropertiesList from "./components/PropertiesList";
import AdminDashboard from "./pages/AdminDashboard";
import ProtectedAdminRoute from "./components/ProtectedAdminRoute";

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Header />
      <main style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/listings" element={<Listings />} />
          <Route path="/property/:id" element={<Property />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignupForm />} />
          <Route path="/me" element={<div>My Profile</div>} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminDashboard />
              </ProtectedAdminRoute>
            }
          />
          <Route path="/profile" element={<Profile />} />
          <Route path="/post-property" element={<AddPropertyForm />} />
          <Route path="/my-properties" element={<PropertiesList />} />
          <Route path="*" element={<div>404 Not Found</div>} />
        </Routes>
      </main>
      <Footer />
    </BrowserRouter>
  );
};

export default App;
