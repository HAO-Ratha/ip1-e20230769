import { IsEmail, IsString, Matches, ValidateIf } from 'class-validator';

export class CreateUserDto {
  @IsString() @Matches(/\S/)
  name!: string;

  @IsEmail()
  email!: string;
}

export class UpdateUserDto {
  @ValidateIf((_, value) => value !== undefined) @IsString() @Matches(/\S/)
  name?: string;

  @ValidateIf((_, value) => value !== undefined) @IsEmail()
  email?: string;
}
