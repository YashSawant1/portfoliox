import {
  StrictMode,
} from "react";

import {
  createRoot,
} from "react-dom/client";

import {
  BrowserRouter,
} from "react-router-dom";

import {
  GoogleOAuthProvider,
} from "@react-oauth/google";

import App from "./App.jsx";

import "./styles/globals.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/auth.css";
import "./styles/dashboard.css";


const googleClientId =
  import.meta.env
    .VITE_GOOGLE_CLIENT_ID
  || "";


createRoot(
  document.getElementById("root")
).render(
  <StrictMode>

    <GoogleOAuthProvider
      clientId={googleClientId}
    >
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </GoogleOAuthProvider>

  </StrictMode>
);