<?php

namespace App\Repositories;

use App\Models\LogbookEventTemplate;

class LogbookEventTemplateRepository
{
    public function allByTransmissionId($transmissionId)
    {
        return LogbookEventTemplate::where('transmission_id', $transmissionId)
            ->orderBy('start_time')
            ->orderBy('name')
            ->get();
    }

    public function create(array $data): LogbookEventTemplate
    {
        return LogbookEventTemplate::create($data);
    }

    public function update(LogbookEventTemplate $template, array $data): LogbookEventTemplate
    {
        $template->update($data);

        return $template;
    }

    public function delete(LogbookEventTemplate $template): bool
    {
        return (bool) $template->delete();
    }
}
