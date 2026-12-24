import { ReactElement } from "react";
import { createPortal } from "react-dom";
import { TourId } from "../tours/registry";
import { HelpCircle } from "lucide-react";
import { startTour } from "../tours/tourstore";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactElement;
  title?: string;
  footer?: ReactElement;
  className?: string;
  tourId?: TourId; // if set: shows "?" button that starts tutorial tour
}

export default function Modal(props: ModalProps) {
  if (!props.open) return null;

  return createPortal(
    <div className="modal fixed inset-0 z-[9999] flex items-center justify-center bg-black/50">
      <div
        className={`modal-main relative z-[10000] bg-white rounded-lg shadow-lg ${props.className || ""}`}
        data-tour={props.tourId ? `${props.tourId}-modal` : undefined}
      >
        <div className="modal-header flex justify-between items-center p-4">
          <h2>{props.title || "Modal Title"}</h2>
          <div className="flex items-center gap-2">
            {props.tourId && (
                <button
                  type="button"
                  aria-label="Show tutorial for this dialog"
                  title="Tutorial"
                  className="rounded-full p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                  onClick={() => startTour(props.tourId!, "modal")}
                >
                  <HelpCircle className="w-5 h-5" />
                </button>
              )}
            <button
              className="qwm-close !static !float-none flex items-center"
              aria-label="Close"
              onClick={props.onClose}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M12.6666667,11.3333333 L20,11.3333333 L20,12.6666667 L12.6666667,12.6666667 L12.6666667,20 L11.3333333,20 L11.3333333,12.6666667 L4,12.6666667 L4,11.3333333 L11.3333333,11.3333333 L11.3333333,4 L12.6666667,4 L12.6666667,11.3333333 Z"
                  transform="rotate(45 13.414 8.586)"
                />
              </svg>
            </button>
          </div>
        </div>

        <hr className="modal-divider" />

        <div className="modal-body p-4">{props.children}</div>

        {props.footer && (
          <div className="btn-container p-4 flex justify-end space-x-2">
            {props.footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
