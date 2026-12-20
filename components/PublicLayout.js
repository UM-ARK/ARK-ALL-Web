import React from "react";
import Navbar from "./navbar";
import Footer from "./footer";
import PopupWidget from "./popupWidget";

/**
 * 公開頁共用佈局。
 * 導航欄與頁腳放在 _app 層渲染，頁面之間切換時保持同一個實例，不會卸載重建而閃爍。
 * @prop {object} layout - `navbar` 為導航欄 props，`popup` 控制右下角聯絡按鈕。
 */
const PublicLayout = ({ layout, children }) => {
  return (
    <>
      <Navbar {...layout.navbar} />
      {children}
      <Footer selected={layout.navbar?.selected} />
      {layout.popup && <PopupWidget />}
    </>
  );
};

export default PublicLayout;
