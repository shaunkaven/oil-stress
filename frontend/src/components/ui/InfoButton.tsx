import { Info, X } from "lucide-react";

interface InfoButtonProps {
  title: string;
  children: React.ReactNode;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}

export function InfoButton({ title, children, isOpen, onOpen, onClose }: InfoButtonProps) {
  return (
    <>
      <button className="icon-button" type="button" aria-label={`About ${title}`} onClick={onOpen}>
        <Info size={16} />
      </button>
      {isOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={onClose}>
          <section className="modal-panel" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <h3>{title}</h3>
              <button className="icon-button" type="button" aria-label="Close" onClick={onClose}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">{children}</div>
          </section>
        </div>
      ) : null}
    </>
  );
}

