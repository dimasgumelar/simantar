<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        <!-- Favicon -->
        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" rel="stylesheet" />

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @if (in_array($page['component'], ['Logbooks/Index', 'Logbooks/DayView', 'Logbooks/Show'], true))
            <div id="logbook-initial-loading" class="fixed inset-0 z-[9999] flex bg-base-100" role="status" aria-label="Memuat logbook">
                <div class="hidden w-60 shrink-0 flex-col gap-4 bg-base-200 p-4 sm:flex">
                    <div class="skeleton mb-6 h-8 w-32"></div>
                    @foreach ([1, 2, 3, 4, 5] as $item)
                        <div class="skeleton h-6 w-full"></div>
                    @endforeach
                </div>
                <div class="flex min-w-0 flex-1 flex-col">
                    <div class="navbar h-16 bg-base-100 shadow-sm">
                        <div class="skeleton h-8 w-36"></div>
                    </div>
                    <main class="flex-1 overflow-y-auto p-6">
                        <div class="card w-full bg-base-100 shadow-sm">
                            <div class="card-body gap-6">
                                <div class="skeleton h-6 w-40"></div>
                                <div class="skeleton h-12 w-full"></div>
                                <div class="skeleton h-12 w-full"></div>
                                <div class="skeleton h-12 w-full"></div>
                                <div class="skeleton h-48 w-full"></div>
                                <div class="skeleton h-48 w-full"></div>
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        @endif
        @inertia
    </body>
</html>
