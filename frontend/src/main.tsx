import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans";
import "./styles.css";
import Calculator from "./Calculator";

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <Calculator />
    </StrictMode>,
  );
