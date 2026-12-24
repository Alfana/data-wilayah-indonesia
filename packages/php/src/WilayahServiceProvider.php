<?php

declare(strict_types=1);

namespace Alfana\Wilayah;

use Alfana\Wilayah\Console\SeedWilayahCommand;
use Illuminate\Support\ServiceProvider;

final class WilayahServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__ . '/../config/wilayah.php', 'wilayah');

        $this->app->singleton('wilayah-indonesia', static function ($app): Wilayah {
            $path = $app['config']->get('wilayah.data_path');
            if (is_string($path) && $path !== '') {
                Wilayah::setDataPath($path);
            }

            return new Wilayah();
        });
    }

    public function boot(): void
    {
        if (! $this->app->runningInConsole()) {
            return;
        }

        $this->publishes([
            __DIR__ . '/../config/wilayah.php' => $this->app->configPath('wilayah.php'),
        ], 'wilayah-config');

        $this->publishes([
            __DIR__ . '/../database/migrations' => $this->app->databasePath('migrations'),
        ], 'wilayah-migrations');

        $this->loadMigrationsFrom(__DIR__ . '/../database/migrations');

        $this->commands([SeedWilayahCommand::class]);
    }
}
