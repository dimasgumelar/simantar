<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LogbookEventTemplate extends Model
{
    protected $fillable = [
        'transmission_id',
        'name',
        'start_time',
        'end_time',
    ];

    public function transmission()
    {
        return $this->belongsTo(Transmission::class);
    }
}
