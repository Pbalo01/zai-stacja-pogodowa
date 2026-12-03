<?php

namespace App\Http;

use App\Exception\ValidationProblemException;
use Symfony\Component\Validator\Exception\ValidationFailedException;

final class ValidationErrors
{
    /** @return list<array{field: string, message: string}> */
    public static function fromException(\Throwable $exception): array
    {
        if ($exception instanceof ValidationProblemException) {
            return $exception->getErrors();
        }

        $previous = $exception->getPrevious();
        if (!$previous instanceof ValidationFailedException) {
            return [];
        }

        $errors = [];
        foreach ($previous->getViolations() as $violation) {
            $errors[] = [
                'field' => $violation->getPropertyPath() ?: '(body)',
                'message' => (string) $violation->getMessage(),
            ];
        }

        return $errors;
    }
}
