import React from "react";
import LoginForm from "../components/LoginForm";

const Login: React.FC = () => {
  const handleLogin = (data: any) => {
    // placeholder: call /api/users/login in real app
    console.log("login data", data);
    alert("Login submitted (placeholder)");
  };

  return (
    <div style={{ maxWidth: 500, margin: "40px auto" }}>
      <h2>Login</h2>
      <LoginForm onLogin={handleLogin} />
    </div>
  );
};

export default Login;
