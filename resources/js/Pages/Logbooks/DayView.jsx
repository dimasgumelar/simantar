import React, { useRef, useState } from "react";
import { Head, router } from "@inertiajs/react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import Breadcrumbs from "@/Components/Breadcrumbs";
import { DownloadDropdownButton } from "@/Components/Button";
import { InputDropdownManual } from "@/Components/FormInput";
import { DateInput } from "@/Components/Flatpickr";
import { inertiaGet, parseDate } from "@/utils/helper-function";
import { BreadcrumbsLogbooks } from "@/Pages/Logbooks/Constant";
import LogbookTabs from "./Partials/LogbookTabs";
import PowerList from "./Partials/PowerList";
import PetugasList from "./Partials/PetugasList";

function formatDateStr(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

function todayStr() {
    return formatDateStr(new Date());
}

function shiftDateStr(dateStr, days) {
    const [year, month, day] = (dateStr || todayStr()).split("-").map(Number);
    return formatDateStr(new Date(year, month - 1, day + days));
}

export default function LogbooksDayView({
    transmissions,
    transmissionId,
    tanggal,
    logbook,
    latestCopyableDate,
    eventNameSuggestions = [],
    eventTemplates = [],
}) {
    const [selectedTransmission, setSelectedTransmission] =
        useState(transmissionId);
    const [selectedDate, setSelectedDate] = useState(tanggal);
    const [creating, setCreating] = useState(false);
    const [dateNavigationLoading, setDateNavigationLoading] = useState(null);
    const creatingRef = useRef(false);
    const dateNavigationLoadingRef = useRef(false);

    const breadcrumbs = [
        <BreadcrumbsLogbooks />,
        selectedDate === todayStr() ? "Hari Ini" : parseDate(selectedDate),
    ];

    function applyFilters(overrides = {}) {
        inertiaGet("logbooks.index", {
            transmission_id: selectedTransmission,
            tanggal: selectedDate,
            ...overrides,
        });
    }

    function handleTransmissionChange(e) {
        const value = e.target.value;
        setSelectedTransmission(value);
        applyFilters({ transmission_id: value });
    }

    function handleDateChange(value) {
        setSelectedDate(value);
        applyFilters({ tanggal: value });
    }

    function handleDateNavigation(days) {
        if (dateNavigationLoadingRef.current) return;

        const nextDate = shiftDateStr(selectedDate, days);
        dateNavigationLoadingRef.current = true;
        setDateNavigationLoading(days);
        setSelectedDate(nextDate);

        router.get(
            route("logbooks.index"),
            {
                transmission_id: selectedTransmission,
                tanggal: nextDate,
            },
            {
                preserveState: true,
                replace: true,
                onFinish: () => {
                    dateNavigationLoadingRef.current = false;
                    setDateNavigationLoading(null);
                },
            }
        );
    }

    function handleCreate() {
        if (creatingRef.current) return;
        creatingRef.current = true;

        router.post(
            route("logbooks.store"),
            {
                transmission_id: selectedTransmission,
                tanggal: selectedDate,
            },
            {
                onStart: () => setCreating(true),
                onFinish: () => {
                    creatingRef.current = false;
                    setCreating(false);
                },
            }
        );
    }

    function handleDownloadPdf() {
        window.location.href = route("logbooks.pdf", logbook.id);
    }

    function handleDownloadCsv() {
        window.location.href = route("logbooks.csv", logbook.id);
    }

    return (
        <AuthenticatedLayout>
            <Head title="Logbook" />
            <div className="card bg-base-100 shadow-sm w-full">
                <div className="card-body">
                    <div className="flex items-center justify-between">
                        <Breadcrumbs list={breadcrumbs} />
                        {logbook && (
                            <DownloadDropdownButton
                                options={[
                                    {
                                        label: "PDF",
                                        onClick: handleDownloadPdf,
                                    },
                                    {
                                        label: "CSV",
                                        onClick: handleDownloadCsv,
                                    },
                                ]}
                            />
                        )}
                    </div>

                    <div className="overflow-x-auto mt-2">
                        <table className="table">
                            <tbody>
                                <tr>
                                    <th className="w-32 align-middle">
                                        Transmisi
                                    </th>
                                    <td>
                                        <InputDropdownManual
                                            label=""
                                            value={selectedTransmission}
                                            onChange={handleTransmissionChange}
                                            list={transmissions}
                                        />
                                    </td>
                                </tr>
                                <tr>
                                    <th className="w-32 align-middle">
                                        Tanggal
                                    </th>
                                    <td>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                className="btn btn-square btn-outline"
                                                title="Hari sebelumnya"
                                                onClick={() =>
                                                    handleDateNavigation(-1)
                                                }
                                                disabled={
                                                    dateNavigationLoading !==
                                                    null
                                                }
                                            >
                                                {dateNavigationLoading ===
                                                -1 ? (
                                                    <span className="loading loading-spinner loading-sm"></span>
                                                ) : (
                                                    <FaChevronLeft />
                                                )}
                                            </button>
                                            <div className="flex-1">
                                                <DateInput
                                                    label=""
                                                    value={selectedDate}
                                                    onChange={handleDateChange}
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                className="btn btn-square btn-outline"
                                                title="Hari berikutnya"
                                                onClick={() =>
                                                    handleDateNavigation(1)
                                                }
                                                disabled={
                                                    dateNavigationLoading !==
                                                    null
                                                }
                                            >
                                                {dateNavigationLoading ===
                                                1 ? (
                                                    <span className="loading loading-spinner loading-sm"></span>
                                                ) : (
                                                    <FaChevronRight />
                                                )}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                                <tr>
                                    <th className="w-32 align-middle">
                                        Power Transmisi
                                    </th>
                                    <td>
                                        {logbook ? (
                                            <PowerList
                                                logbook={logbook}
                                                canManage={true}
                                            />
                                        ) : (
                                            <span className="text-sm opacity-70">
                                                Buat logbook terlebih dahulu
                                                untuk mencatat power.
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {!selectedTransmission ? (
                        <div className="mt-6 text-center text-sm opacity-70">
                            Anda tidak memiliki akses ke transmisi manapun.
                        </div>
                    ) : logbook ? (
                        <>
                            <PetugasList logbook={logbook} />
                            <LogbookTabs
                                logbook={logbook}
                                canManage={true}
                                latestCopyableDate={latestCopyableDate}
                                eventNameSuggestions={eventNameSuggestions}
                                eventTemplates={eventTemplates}
                            />
                        </>
                    ) : (
                        <div className="mt-6 flex flex-col items-center gap-3 py-8 text-center">
                            <p className="opacity-70">
                                Belum ada logbook untuk transmisi dan tanggal
                                ini.
                            </p>
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={handleCreate}
                                disabled={creating}
                            >
                                {creating ? (
                                    <>
                                        <span className="loading loading-spinner loading-sm"></span>
                                        Memproses...
                                    </>
                                ) : (
                                    "Buat Logbook"
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
