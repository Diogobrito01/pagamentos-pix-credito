import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../../../domain/entities/payment.entity';
import {
  PaymentRepository as IPaymentRepository,
  PaymentFilters,
} from '../../../domain/repositories/payment.repository.interface';
import { PaymentOrmEntity } from '../entities/payment.orm-entity';
import { PaymentMethod } from '../../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../../domain/enums/payment-status.enum';

@Injectable()
export class PaymentRepository implements IPaymentRepository {
  constructor(
    @InjectRepository(PaymentOrmEntity)
    private readonly ormRepository: Repository<PaymentOrmEntity>,
  ) {}

  async create(payment: Payment): Promise<Payment> {
    const ormEntity = this.toOrmEntity(payment);
    const saved = await this.ormRepository.save(ormEntity);
    return this.toDomainEntity(saved);
  }

  async findById(id: string): Promise<Payment | null> {
    const ormEntity = await this.ormRepository.findOne({ where: { id } });
    return ormEntity ? this.toDomainEntity(ormEntity) : null;
  }

  async findAll(filters?: PaymentFilters): Promise<Payment[]> {
    const queryBuilder = this.ormRepository.createQueryBuilder('payment');

    if (filters?.cpf) {
      queryBuilder.andWhere('payment.cpf = :cpf', { cpf: filters.cpf });
    }

    if (filters?.paymentMethod) {
      queryBuilder.andWhere('payment.paymentMethod = :paymentMethod', {
        paymentMethod: filters.paymentMethod,
      });
    }

    if (filters?.status) {
      queryBuilder.andWhere('payment.status = :status', {
        status: filters.status,
      });
    }

    queryBuilder.orderBy('payment.createdAt', 'DESC');

    const ormEntities = await queryBuilder.getMany();
    return ormEntities.map((entity) => this.toDomainEntity(entity));
  }

  async update(payment: Payment): Promise<Payment> {
    const ormEntity = this.toOrmEntity(payment);
    const updated = await this.ormRepository.save(ormEntity);
    return this.toDomainEntity(updated);
  }

  private toDomainEntity(ormEntity: PaymentOrmEntity): Payment {
    return new Payment(
      ormEntity.id,
      ormEntity.cpf,
      ormEntity.description,
      parseFloat(ormEntity.amount.toString()),
      ormEntity.paymentMethod,
      ormEntity.status,
      ormEntity.mercadoPagoPreferenceId || undefined,
      ormEntity.mercadoPagoPaymentId || undefined,
      ormEntity.createdAt,
      ormEntity.updatedAt,
    );
  }

  private toOrmEntity(domainEntity: Payment): PaymentOrmEntity {
    const ormEntity = new PaymentOrmEntity();
    if (domainEntity.id) {
      ormEntity.id = domainEntity.id;
    }
    ormEntity.cpf = domainEntity.cpf;
    ormEntity.description = domainEntity.description;
    ormEntity.amount = domainEntity.amount;
    ormEntity.paymentMethod = domainEntity.paymentMethod;
    ormEntity.status = domainEntity.status;
    ormEntity.mercadoPagoPreferenceId = domainEntity.mercadoPagoPreferenceId || null;
    ormEntity.mercadoPagoPaymentId = domainEntity.mercadoPagoPaymentId || null;
    ormEntity.createdAt = domainEntity.createdAt || new Date();
    ormEntity.updatedAt = domainEntity.updatedAt || new Date();
    return ormEntity;
  }
}

