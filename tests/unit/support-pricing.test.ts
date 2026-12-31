import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateCommercialSupportTotal,
  isLedMobileSupport,
  createCommercialPricingEntry,
  normalizeCommercialPricingBySupport,
} from '../../src/lib/supportPricing.ts';

test('agency discount applies only to exhibition value', () => {
  const total = calculateCommercialSupportTotal({
    exhibitionAmount: '1000',
    installationAmount: '100',
    printingAmount: '50',
    agencyDiscountEnabled: true,
    agencyDiscountPercent: '10',
    ledMobileMode: null,
  });
  assert.equal(total, 1050);
});

test('disabled agency discount preserves original exhibition, installation and printing amounts', () => {
  const total = calculateCommercialSupportTotal({
    exhibitionAmount: '1000',
    installationAmount: '100',
    printingAmount: '50',
    agencyDiscountEnabled: false,
    agencyDiscountPercent: '10',
    ledMobileMode: null,
  });
  assert.equal(total, 1150);
});

test('catalog pricing initializes the internal breakdown without enabling a discount', () => {
  assert.deepEqual(createCommercialPricingEntry({
    exhibition_price: '1200',
    installation_price: '300',
    printing_price: '150',
  }), {
    exhibitionAmount: '1200',
    installationAmount: '300',
    printingAmount: '150',
    agencyDiscountEnabled: false,
    agencyDiscountPercent: '',
    ledMobileMode: null,
  });
});

test('validates agency discount range and requires a manual percentage when enabled', () => {
  const base = {
    exhibitionAmount: '1000',
    installationAmount: '0',
    printingAmount: '0',
    agencyDiscountEnabled: true,
    agencyDiscountPercent: '10',
    ledMobileMode: null,
  };
  assert.throws(() => calculateCommercialSupportTotal({ ...base, agencyDiscountPercent: '' }), /Ingresá el porcentaje/);
  assert.throws(() => calculateCommercialSupportTotal({ ...base, agencyDiscountPercent: '100.1' }), /entre 0 y 100/);
  assert.throws(() => calculateCommercialSupportTotal({ ...base, exhibitionAmount: '-1' }), /mayor o igual a cero/);
});

test('normalizes shared and exclusive LED mobile modes and rejects unknown modes or unselected support IDs', () => {
  const normalized = normalizeCommercialPricingBySupport({
    'led-1': {
      exhibitionAmount: '100',
      installationAmount: '0',
      printingAmount: '0',
      agencyDiscountEnabled: false,
      agencyDiscountPercent: '',
      ledMobileMode: 'shared',
    },
  }, ['led-1']);
  assert.equal(normalized['led-1'].ledMobileMode, 'shared');
  assert.throws(() => normalizeCommercialPricingBySupport({
    'led-1': { ...normalized['led-1'], ledMobileMode: 'exclusive-ish' },
  }, ['led-1']), /modalidad de LED móvil/);
  assert.throws(() => normalizeCommercialPricingBySupport({
    'other': normalized['led-1'],
  }, ['led-1']), /no seleccionado/);
});


test('LED mobile detection uses either the support type or its display name', () => {
  assert.equal(isLedMobileSupport({ tipo_soporte: 'LED móvil' }), true);
  assert.equal(isLedMobileSupport({ name: 'Camión LED Móvil Mendoza' }), true);
  assert.equal(isLedMobileSupport({ tipo_soporte: 'Tradicional', name: 'Top Site Panamericana' }), false);
});
