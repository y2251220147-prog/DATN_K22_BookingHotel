import { ChevronLeft, Menu } from "lucide-react";
import React, { useEffect } from "react";
import ListItem from "../ListHeader/ListItem";

interface INavBar {
  open: boolean;
  setOpen: (value: boolean) => void;
}

const NavBar = ({ open, setOpen }: INavBar) => {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open, setOpen]);

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="md:hidden block cursor-pointer rounded-md p-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        aria-label={open ? "Đóng menu" : "Mở menu"}
        aria-expanded={open}
        aria-controls="mobile-navigation"
      >
        <Menu size={28} />
      </button>
      <button
        type="button"
        aria-label="Đóng menu"
        tabIndex={open ? 0 : -1}
        className={`fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 md:hidden ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setOpen(false)}
      />
      <div
        id="mobile-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Điều hướng"
        className={`fixed inset-y-0 right-0 w-[min(88vw,24rem)] bg-slate-950 z-50 shadow-xl transition-transform duration-300 ease-in-out overflow-y-auto overscroll-contain md:hidden
            
            ${
              open ? "translate-x-0" : "translate-x-full"
            } flex flex-col min-h-full `}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b ">
          <button
            className="flex min-h-12 items-center space-x-1 text-white hover:text-blue-300 transition-colors cursor-pointer"
            onClick={() => setOpen(false)}
          >
            <ChevronLeft size={35} />
            <span className="font-medium ">Trở Lại</span>
          </button>
        </div>
        <div className="flex flex-col gap-5">
          <ListItem onNavigate={() => setOpen(false)} />
        </div>
      </div>
    </>
  );
};

export default NavBar;
