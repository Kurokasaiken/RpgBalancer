import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true });
