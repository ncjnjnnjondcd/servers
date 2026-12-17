import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuthAndRbac1700000000001 implements MigrationInterface {
  name = 'AddAuthAndRbac1700000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" ADD CONSTRAINT "UQ_user_name" UNIQUE ("name")`);
    await queryRunner.query(`ALTER TABLE "user" ADD "password_hash" character varying(255)`);
    await queryRunner.query(`ALTER TABLE "user" ADD "role" character varying(32) NOT NULL DEFAULT 'user'`);

    await queryRunner.query(`ALTER TABLE "category" ADD "is_global" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "category" ADD "user_id" uuid`);
    await queryRunner.query(`
      ALTER TABLE "category"
      ADD CONSTRAINT "FK_category_user" FOREIGN KEY ("user_id")
      REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "category" DROP CONSTRAINT "FK_category_user"`);
    await queryRunner.query(`ALTER TABLE "category" DROP COLUMN "user_id"`);
    await queryRunner.query(`ALTER TABLE "category" DROP COLUMN "is_global"`);

    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "role"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "password_hash"`);
    await queryRunner.query(`ALTER TABLE "user" DROP CONSTRAINT "UQ_user_name"`);
  }
}
