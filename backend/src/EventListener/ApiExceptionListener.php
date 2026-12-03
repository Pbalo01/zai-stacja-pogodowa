<?php

namespace App\EventListener;

use App\Http\ProblemResponse;
use App\Http\ValidationErrors;
use Psr\Log\LoggerInterface;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Routing\Exception\MethodNotAllowedException;
use Symfony\Component\Routing\Exception\ResourceNotFoundException;
use Symfony\Component\Security\Core\Exception\AccessDeniedException;
use Symfony\Component\Security\Core\Exception\AuthenticationException;

// Priorytet niższy niż listener Security (1), który zamienia AccessDeniedException
// na 401/403, ale wyższy niż domyślny ErrorListener Symfony (-128).
#[AsEventListener(event: KernelEvents::EXCEPTION, priority: -64)]
final class ApiExceptionListener
{
    public function __construct(private readonly LoggerInterface $logger)
    {
    }

    public function __invoke(ExceptionEvent $event): void
    {
        if (!str_starts_with($event->getRequest()->getPathInfo(), '/api')) {
            return;
        }

        $exception = $event->getThrowable();
        $errors = [];
        $headers = [];

        if ($exception instanceof HttpExceptionInterface) {
            $status = $exception->getStatusCode();
            $headers = $exception->getHeaders();
            $errors = ValidationErrors::fromException($exception);
            $detail = $errors ? 'Dane nie spełniają reguł walidacji.' : $this->describe($exception, $status);
        } elseif ($exception instanceof AuthenticationException) {
            $status = 401;
            $detail = 'Wymagane uwierzytelnienie.';
        } elseif ($exception instanceof AccessDeniedException) {
            $status = 403;
            $detail = 'Brak uprawnień do tej operacji.';
        } else {
            // Nieoczekiwany błąd: szczegóły tylko w logu, nigdy w odpowiedzi
            $status = 500;
            $detail = 'Wystąpił nieoczekiwany błąd serwera.';
            $this->logger->error('Nieobsłużony wyjątek: {message}', ['message' => $exception->getMessage(), 'exception' => $exception]);
        }

        $event->setResponse(new ProblemResponse($status, $detail, $errors, $headers));
    }

    private function describe(HttpExceptionInterface $exception, int $status): string
    {
        $previous = $exception->getPrevious();

        return match (true) {
            $previous instanceof ResourceNotFoundException => 'Nie znaleziono zasobu.',
            $previous instanceof MethodNotAllowedException => 'Metoda HTTP nie jest dozwolona dla tego zasobu.',
            $status >= 500 => 'Wystąpił błąd serwera.',
            default => $exception->getMessage(),
        };
    }
}
