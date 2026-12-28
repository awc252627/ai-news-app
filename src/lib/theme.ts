export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";

// 저장된 값이 없거나 이상하면 null을 돌려준다(그때는 시스템 설정을 따른다).
export function parseTheme(value: string | null | undefined): Theme | null {
  return value === "light" || value === "dark" ? value : null;
}

export function nextTheme(current: Theme): Theme {
  return current === "dark" ? "light" : "dark";
}

// 첫 화면을 그리기 전에 <html>에 dark 클래스를 붙여 깜빡임을 막는다.
// 저장된 선택이 없으면 시스템 설정(prefers-color-scheme)을 따른다.
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.classList.toggle("dark",t==="dark")}catch(e){}})()`;
