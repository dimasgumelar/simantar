import { useRef, useState } from "react";
import { useForm } from "@inertiajs/react";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import DeleteModal from "@/Components/DeleteModal";
import TableNotFound from "@/Components/TableNotFound";
import EventTemplateFormModal from "./EventTemplateFormModal";

export default function EventTemplateList({
    logbook,
    eventTemplates = [],
    canManage,
}) {
    const [formTemplate, setFormTemplate] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [deleteTemplateId, setDeleteTemplateId] = useState(null);
    const modalRef = useRef(null);
    const { delete: destroy, processing: deleting } = useForm();

    const openCreateForm = () => {
        setFormTemplate(null);
        setShowForm(true);
    };

    const openEditForm = (template) => {
        setFormTemplate(template);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setFormTemplate(null);
    };

    const openDeleteModal = (id) => {
        setDeleteTemplateId(id);
        modalRef.current.showModal();
    };

    const closeDeleteModal = () => {
        modalRef.current.close();
        setDeleteTemplateId(null);
    };

    const handleDelete = () => {
        if (!deleteTemplateId || deleting) return;

        destroy(
            route("logbooks.event-templates.destroy", {
                logbook: logbook.id,
                template: deleteTemplateId,
            }),
            {
                preserveScroll: true,
                onSuccess: closeDeleteModal,
                onError: () => alert("Gagal menghapus template acara."),
            }
        );
    };

    return (
        <div className="mt-6">
            <div className="flex items-center justify-between gap-2">
                <div>
                    <h2 className="text-lg font-semibold">Template Acara</h2>
                    <p className="text-sm opacity-70">
                        Template ini digunakan bersama untuk transmisi{" "}
                        {logbook.transmission.name}.
                    </p>
                </div>
                {canManage && (
                    <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={openCreateForm}
                    >
                        <FaPlus />
                        <span className="hidden sm:flex">Tambah Template</span>
                    </button>
                )}
            </div>

            <div className="overflow-x-auto mt-2">
                <table className="table">
                    <thead>
                        <tr>
                            <th></th>
                            <th>Nama Acara</th>
                            <th>Jam Mulai</th>
                            <th>Jam Selesai</th>
                            {canManage && <th></th>}
                        </tr>
                    </thead>
                    <tbody>
                        {eventTemplates.length === 0 ? (
                            <TableNotFound
                                message="Belum ada template acara."
                                colspan={canManage ? 5 : 4}
                            />
                        ) : (
                            eventTemplates.map((template, index) => (
                                <tr key={template.id}>
                                    <th>{index + 1}</th>
                                    <td>{template.name}</td>
                                    <td>{template.start_time.slice(0, 5)}</td>
                                    <td>{template.end_time.slice(0, 5)}</td>
                                    {canManage && (
                                        <td className="flex items-center justify-center gap-2">
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-success"
                                                aria-label={`Ubah template ${template.name}`}
                                                onClick={() =>
                                                    openEditForm(template)
                                                }
                                            >
                                                <FaEdit />
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-error"
                                                aria-label={`Hapus template ${template.name}`}
                                                onClick={() =>
                                                    openDeleteModal(template.id)
                                                }
                                            >
                                                <FaTrash />
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {canManage && (
                <>
                    <EventTemplateFormModal
                        show={showForm}
                        onClose={closeForm}
                        logbookId={logbook.id}
                        template={formTemplate}
                    />
                    <DeleteModal
                        modalRef={modalRef}
                        onCancel={closeDeleteModal}
                        onConfirm={handleDelete}
                        title="template acara"
                        isDeleting={deleting}
                        id="delete_event_template_modal"
                    />
                </>
            )}
        </div>
    );
}
