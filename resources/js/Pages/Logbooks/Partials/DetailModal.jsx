import React from "react";
import {
    FaChevronLeft,
    FaChevronRight,
    FaEdit,
    FaTrash,
} from "react-icons/fa";
import { noteCategoryLabel } from "@/Pages/Logbooks/Constant";

export default function DetailModal({
    modalRef,
    onClose,
    item,
    canManage,
    onEdit,
    onDelete,
    hasPrevious,
    hasNext,
    onPrevious,
    onNext,
}) {
    return (
        <dialog ref={modalRef} className="modal" id="logbook_detail_modal">
            <div className="modal-box">
                {item && (
                    <>
                        <h3 className="font-bold text-lg">
                            {item.type === "event" ? "Detail Acara" : "Detail Keterangan"}
                        </h3>
                        <p className="text-sm opacity-60 mt-2">
                            {item.data.start_time.slice(0, 5)} -{" "}
                            {item.data.end_time.slice(0, 5)}
                        </p>
                        {item.type === "note" && (
                            <span className="badge badge-outline badge-sm mt-2">
                                {noteCategoryLabel(item.data.category)}
                            </span>
                        )}
                        <p className="whitespace-pre-line break-words mt-3">
                            {item.type === "event"
                                ? item.data.name
                                : item.data.notes}
                        </p>
                    </>
                )}
                <div className="modal-action flex-wrap">
                    {item?.type === "event" && (
                        <>
                            <button
                                type="button"
                                className="btn"
                                onClick={onPrevious}
                                disabled={!hasPrevious}
                                aria-label="Acara sebelumnya"
                            >
                                <FaChevronLeft />
                                Sebelumnya
                            </button>
                            <button
                                type="button"
                                className="btn"
                                onClick={onNext}
                                disabled={!hasNext}
                                aria-label="Acara berikutnya"
                            >
                                Berikutnya
                                <FaChevronRight />
                            </button>
                        </>
                    )}
                    {canManage && item && (
                        <>
                            <button
                                className="btn btn-success"
                                onClick={() => onEdit(item)}
                            >
                                <FaEdit />
                                Edit
                            </button>
                            <button
                                className="btn btn-error"
                                onClick={() => onDelete(item)}
                            >
                                <FaTrash />
                                Hapus
                            </button>
                        </>
                    )}
                    <button onClick={onClose} className="btn">
                        Tutup
                    </button>
                </div>
            </div>
            <form method="dialog" className="modal-backdrop">
                <button onClick={onClose}>tutup</button>
            </form>
        </dialog>
    );
}
