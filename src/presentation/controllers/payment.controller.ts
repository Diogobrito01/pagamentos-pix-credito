import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { CreatePaymentWithIntegrationUseCase } from '../../application/use-cases/create-payment-with-integration.use-case';
import { UpdatePaymentUseCase } from '../../application/use-cases/update-payment.use-case';
import { GetPaymentByIdUseCase } from '../../application/use-cases/get-payment-by-id.use-case';
import { ListPaymentsUseCase } from '../../application/use-cases/list-payments.use-case';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { UpdatePaymentDto } from '../dto/update-payment.dto';
import { PaymentResponseDto } from '../dto/payment-response.dto';
import { PaymentQueryDto } from '../dto/payment-query.dto';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';
import { Payment } from '../../domain/entities/payment.entity';
import { UUIDValidationPipe } from '../../shared/pipes/uuid-validation.pipe';

@ApiTags('Payments')
@Controller('api/payment')
export class PaymentController {
  constructor(
    private readonly createPaymentWithIntegrationUseCase: CreatePaymentWithIntegrationUseCase,
    private readonly updatePaymentUseCase: UpdatePaymentUseCase,
    private readonly getPaymentByIdUseCase: GetPaymentByIdUseCase,
    private readonly listPaymentsUseCase: ListPaymentsUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar um novo pagamento' })
  @ApiResponse({
    status: 201,
    description: 'Pagamento criado com sucesso',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  async create(@Body() createPaymentDto: CreatePaymentDto): Promise<PaymentResponseDto> {
    const result = await this.createPaymentWithIntegrationUseCase.execute(createPaymentDto);
    return this.toResponseDto(result.payment, result.mercadoPagoData);
  }

  @Get()
  @ApiOperation({ summary: 'Listar pagamentos com filtros opcionais' })
  @ApiQuery({ name: 'cpf', required: false, type: String })
  @ApiQuery({ name: 'paymentMethod', required: false, enum: PaymentMethod })
  @ApiQuery({ name: 'status', required: false, enum: PaymentStatus })
  @ApiResponse({
    status: 200,
    description: 'Lista de pagamentos',
    type: [PaymentResponseDto],
  })
  async findAll(@Query() query: PaymentQueryDto): Promise<PaymentResponseDto[]> {
    const payments = await this.listPaymentsUseCase.execute({
      cpf: query.cpf,
      paymentMethod: query.paymentMethod,
      status: query.status,
    });
    return payments.map((payment) => this.toResponseDto(payment));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar pagamento por ID' })
  @ApiParam({ 
    name: 'id', 
    description: 'ID do pagamento (UUID válido)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Pagamento encontrado',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'ID inválido (deve ser um UUID válido)' })
  @ApiResponse({ status: 404, description: 'Pagamento não encontrado' })
  async findOne(@Param('id', UUIDValidationPipe) id: string): Promise<PaymentResponseDto> {
    const payment = await this.getPaymentByIdUseCase.execute(id);
    return this.toResponseDto(payment);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Atualizar um pagamento existente',
    description: 'Atualiza o status de um pagamento. Apenas o campo "status" pode ser enviado no body. Apenas pagamentos com status PENDING podem ser atualizados.',
  })
  @ApiParam({ 
    name: 'id', 
    description: 'ID do pagamento (UUID válido)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Pagamento atualizado com sucesso',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'ID inválido, pagamento não pode ser atualizado ou dados inválidos' })
  @ApiResponse({ status: 404, description: 'Pagamento não encontrado' })
  async update(
    @Param('id', UUIDValidationPipe) id: string,
    @Body() updatePaymentDto: UpdatePaymentDto,
  ): Promise<PaymentResponseDto> {
    const payment = await this.updatePaymentUseCase.execute(id, updatePaymentDto);
    return this.toResponseDto(payment);
  }

  private toResponseDto(
    payment: Payment,
    mercadoPagoData?: { preferenceId: string; initPoint: string },
  ): PaymentResponseDto {
    return {
      id: payment.id,
      cpf: payment.cpf,
      description: payment.description,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      mercadoPagoPreferenceId:
        mercadoPagoData?.preferenceId || payment.mercadoPagoPreferenceId,
      mercadoPagoPaymentId: payment.mercadoPagoPaymentId,
      initPoint: mercadoPagoData?.initPoint,
      createdAt: payment.createdAt || new Date(),
      updatedAt: payment.updatedAt || new Date(),
    };
  }
}

