import { useEffect, useState } from "react";
import { useForm } from "@inertiajs/react";
import Modal from "@/Components/Modal";
import { Input, InputDropdownManual } from "@/Components/FormInput";
import { TimeInput } from "@/Components/Flatpickr";

export default function EventFormModal({
    show,
    onClose,
    logbookId,
    event = null,
    nameSuggestions = [],
    eventTemplates = [],
    initialStartTime = "",
    initialEndTime = "",
}) {
    const isEdit = !!event;
    const [selectedTemplateId, setSelectedTemplateId] = useState("");
    const templateOptions = eventTemplates.map((template) => ({
        ...template,
        id: String(template.id),
        label: `${template.name} (${template.start_time.slice(0, 5)} - ${template.end_time.slice(0, 5)})`,
    }));
    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            name: "",
            start_time: "",
            end_time: "",
        });

    useEffect(() => {
        if (show) {
            setData({
                name: event?.name || "",
                start_time:
                    event?.start_time?.slice(0, 5) || initialStartTime,
                end_time: event?.end_time?.slice(0, 5) || initialEndTime,
            });
            setSelectedTemplateId("");
            clearErrors();
        }
    }, [show, event, initialStartTime, initialEndTime]);

    const submit = (e) => {
        e.preventDefault();
        const routeName = isEdit
            ? "logbooks.events.update"
            : "logbooks.events.store";
        const routeParams = isEdit
            ? { logbook: logbookId, event: event.id }
            : logbookId;

        post(route(routeName, routeParams), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onClose();
            },
        });
    };

    const applyTemplate = (e) => {
        const template = eventTemplates.find(
            (item) => String(item.id) === e.target.value
        );
        setSelectedTemplateId(e.target.value);
        if (template) {
            setData({
                name: template.name,
                start_time: template.start_time.slice(0, 5),
                end_time: template.end_time.slice(0, 5),
            });
        }
    };

    return (
        <Modal show={show} onClose={onClose} maxWidth="md">
            <form onSubmit={submit} className="p-6 space-y-4">
                <h2 className="text-lg font-semibold">
                    {isEdit ? "Ubah Acara" : "Tambah Acara"}
                </h2>
                {!isEdit && eventTemplates.length > 0 && (
                    <InputDropdownManual
                        label="Gunakan Template Acara"
                        value={selectedTemplateId}
                        onChange={applyTemplate}
                        list={templateOptions}
                        labelKey="label"
                        placeholder="Pilih template (opsional)"
                    />
                )}
                <Input
                    isRequired={true}
                    type="text"
                    label="Nama Acara"
                    placeholder="Nama Acara"
                    value={data.name}
                    onChange={(e) => setData("name", e.target.value)}
                    error={errors.name}
                    list="event-name-suggestions"
                />
                <datalist id="event-name-suggestions">
                    {nameSuggestions.map((name) => (
                        <option key={name} value={name} />
                    ))}
                </datalist>
                <TimeInput
                    isRequired={true}
                    label="Jam Mulai"
                    value={data.start_time}
                    onChange={(value) => setData("start_time", value)}
                    error={errors.start_time}
                />
                <TimeInput
                    isRequired={true}
                    label="Jam Selesai"
                    value={data.end_time}
                    onChange={(value) => setData("end_time", value)}
                    error={errors.end_time}
                />
                <div className="flex justify-end gap-2">
                    <button type="button" className="btn" onClick={onClose}>
                        Batal
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={processing}
                    >
                        {processing ? (
                            <span className="loading loading-spinner loading-sm"></span>
                        ) : isEdit ? (
                            "Simpan"
                        ) : (
                            "Tambah"
                        )}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
