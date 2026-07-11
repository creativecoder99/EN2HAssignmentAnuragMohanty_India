import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1720684800000 implements MigrationInterface {
  name = 'InitialSchema1720684800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enable uuid-ossp extension for UUID generation
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "password" character varying NOT NULL,
        "hashedRefreshToken" character varying,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_fe0bb3f65e3ee4e5e1654112422" UNIQUE ("email"),
        CONSTRAINT "PK_a3c148ecfd58a56505f5b9d3000" PRIMARY KEY ("id")
      )
    `);

    // Create services table
    await queryRunner.query(`
      CREATE TABLE "services" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" character varying NOT NULL,
        "description" text NOT NULL,
        "duration" integer NOT NULL,
        "price" numeric(10,2) NOT NULL,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_c5113ab1e405f6e80b27131d900" PRIMARY KEY ("id")
      )
    `);

    // Create bookings table
    await queryRunner.query(`
      CREATE TABLE "bookings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "customerName" character varying NOT NULL,
        "customerEmail" character varying NOT NULL,
        "customerPhone" character varying NOT NULL,
        "serviceId" uuid NOT NULL,
        "bookingDate" date NOT NULL,
        "bookingTime" character varying NOT NULL,
        "status" character varying NOT NULL DEFAULT 'PENDING',
        "notes" text,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_bee6805982cc1e622b94eb6b813" PRIMARY KEY ("id"),
        CONSTRAINT "FK_bookings_services" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE RESTRICT
      )
    `);

    // Create partial unique index to prevent duplicate booking for same service, date, time unless cancelled
    await queryRunner.query(`
      CREATE UNIQUE INDEX "idx_service_date_time_active" 
      ON "bookings" ("serviceId", "bookingDate", "bookingTime") 
      WHERE "status" != 'CANCELLED'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "idx_service_date_time_active"`);
    await queryRunner.query(
      `ALTER TABLE "bookings" DROP CONSTRAINT "FK_bookings_services"`,
    );
    await queryRunner.query(`DROP TABLE "bookings"`);
    await queryRunner.query(`DROP TABLE "services"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
