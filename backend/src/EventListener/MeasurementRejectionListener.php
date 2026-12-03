<?php

namespace App\EventListener;

use App\Http\ValidationErrors;
use Psr\Log\LoggerInterface;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;

#[AsEventListener(event: KernelEvents::EXCEPTION)]
final class MeasurementRejectionListener
{
    public function __construct(private readonly LoggerInterface $sensorLogger)
    {
    }

    public function __invoke(ExceptionEvent $event): void
    {
        $request = $event->getRequest();
        $exception = $event->getThrowable();
        if ('api_measurements_create' !== $request->attributes->get('_route') || !$exception instanceof HttpExceptionInterface) {
            return;
        }

        $status = $exception->getStatusCode();
        if (401 !== $status && 422 !== $status) {
            return;
        }

        $this->sensorLogger->warning('Odrzucono wynik ({status}, czujnik: {sensor}): {reason}', [
            'status' => $status,
            'reason' => $exception->getMessage(),
            'errors' => ValidationErrors::fromException($exception),
            'sensor' => $request->attributes->get('sensorId', 'nieznany'),
            'ip' => $request->getClientIp(),
        ]);
    }
}
