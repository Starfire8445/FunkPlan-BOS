import ReactDOM from "react-dom/client";
import App from "./App";
import { registerOfflineSupport } from "./lib/pwa";
import "./styles.css";

registerOfflineSupport();
ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
