// SPDX-License-Identifier: CC-BY-SA-4.0
import { createRoot } from "react-dom/client";
import Viewer from "../../frontend/src/anatomy/Viewer";
const root = createRoot(document.getElementById("root"));
const model = document.getElementById("model");
const asset = Uint8Array.from(atob(model.textContent), (c) =>
  c.charCodeAt(0),
).buffer;
model.remove();
window.update = ({ labels, ...props }) =>
  root.render(
    <Viewer
      {...props}
      asset={asset}
      t={(key) => labels[key] || key}
      onSelect={(key) => window.ReactNativeWebView?.postMessage(key)}
    />,
  );
