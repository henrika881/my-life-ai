<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('mylife:fetch-opportunities')->dailyAt('07:00');
Schedule::command('mylife:scan-alerts')->dailyAt('07:30');
Schedule::command('mylife:process-recurring')->dailyAt('00:05');
