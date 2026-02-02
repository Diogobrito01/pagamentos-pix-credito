/**
 * Utilitários para manipulação de datas e timezones
 * 
 * Boas Práticas:
 * - Banco sempre armazena em UTC
 * - Conversão para timezone local apenas na apresentação
 */

/**
 * Converte uma data UTC para o timezone especificado
 * @param date Data em UTC
 * @param timezone Timezone de destino (padrão: America/Sao_Paulo)
 * @returns String ISO 8601 no timezone especificado
 */
export function convertToTimezone(
  date: Date | string | undefined,
  timezone: string = 'America/Sao_Paulo',
): string | undefined {
  if (!date) return undefined;

  const dateObj = date instanceof Date ? date : new Date(date);
  
  if (isNaN(dateObj.getTime())) {
    return undefined;
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3,
    hour12: false,
  });

  const parts = formatter.formatToParts(dateObj);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  const hour = parts.find((p) => p.type === 'hour')?.value;
  const minute = parts.find((p) => p.type === 'minute')?.value;
  const second = parts.find((p) => p.type === 'second')?.value;
  const fractionalSecond = parts.find((p) => p.type === 'fractionalSecond')?.value || '000';

  return `${year}-${month}-${day}T${hour}:${minute}:${second}.${fractionalSecond}Z`;
}

/**
 * Converte uma data para ISO string no timezone especificado
 * @param date Data
 * @param timezone Timezone (padrão: America/Sao_Paulo)
 * @returns String ISO 8601
 */
export function toISOStringInTimezone(
  date: Date | string | undefined,
  timezone: string = 'America/Sao_Paulo',
): string | undefined {
  return convertToTimezone(date, timezone);
}
