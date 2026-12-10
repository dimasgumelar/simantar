<?php

namespace App\Http\Controllers;

use App\Models\Logbook;
use App\Models\LogbookEventTemplate;
use App\Services\LogbookService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LogbookEventTemplateController extends Controller
{
    protected $logbookService;

    public function __construct(LogbookService $logbookService)
    {
        $this->logbookService = $logbookService;
    }

    public function store(Logbook $logbook, Request $request)
    {
        $this->authorizeTransmission($logbook, $request);

        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('logbook_event_templates', 'name')
                    ->where('transmission_id', $logbook->transmission_id),
            ],
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
        ]);

        $this->logbookService->createEventTemplate(
            $logbook->transmission_id,
            $data['name'],
            $data['start_time'],
            $data['end_time']
        );

        return redirect()->back()->with('success', 'Berhasil membuat template acara.');
    }

    public function update(Logbook $logbook, LogbookEventTemplate $template, Request $request)
    {
        $this->authorizeTransmission($logbook, $request);
        abort_unless((int) $template->transmission_id === (int) $logbook->transmission_id, 404);

        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('logbook_event_templates', 'name')
                    ->where('transmission_id', $logbook->transmission_id)
                    ->ignore($template->id),
            ],
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
        ]);

        $this->logbookService->updateEventTemplate(
            $template,
            $data['name'],
            $data['start_time'],
            $data['end_time']
        );

        return redirect()->back()->with('success', 'Berhasil mengubah template acara.');
    }

    public function destroy(Logbook $logbook, LogbookEventTemplate $template, Request $request)
    {
        $this->authorizeTransmission($logbook, $request);
        abort_unless((int) $template->transmission_id === (int) $logbook->transmission_id, 404);

        $this->logbookService->deleteEventTemplate($template);

        return redirect()->back()->with('success', 'Berhasil menghapus template acara.');
    }

    private function authorizeTransmission(Logbook $logbook, Request $request): void
    {
        $accessibleIds = $this->logbookService
            ->getAccessibleTransmissions($request->user())
            ->pluck('id')
            ->all();
        abort_unless(in_array($logbook->transmission_id, $accessibleIds), 403);
    }
}
