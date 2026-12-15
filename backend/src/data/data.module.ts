import { Global, Module } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { Store } from './store.js';

@Global()
@Module({ providers: [Clock, Store], exports: [Clock, Store] })
export class DataModule {}
