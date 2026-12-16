import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TABLE "currency" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "code" character varying(10) NOT NULL,
        "rate" numeric(12,4) NOT NULL,
        CONSTRAINT "UQ_currency_code" UNIQUE ("code"),
        CONSTRAINT "PK_currency_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "user" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(255) NOT NULL,
        "default_currency_id" uuid,
        CONSTRAINT "PK_user_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_user_default_currency" FOREIGN KEY ("default_currency_id")
          REFERENCES "currency"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "category" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(255) NOT NULL,
        CONSTRAINT "PK_category_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "record" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "category_id" uuid NOT NULL,
        "currency_id" uuid,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "amount" numeric(12,2) NOT NULL,
        CONSTRAINT "PK_record_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_record_user" FOREIGN KEY ("user_id")
          REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_record_category" FOREIGN KEY ("category_id")
          REFERENCES "category"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_record_currency" FOREIGN KEY ("currency_id")
          REFERENCES "currency"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "record"`);
    await queryRunner.query(`DROP TABLE "category"`);
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP TABLE "currency"`);
  }
}
