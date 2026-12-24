'use strict';

const assert = require('proclaim');
const runPa11yCli = require('../helper/pa11y-cli');

// Note: we use the JSON reporter in here to make it easier
// to inspect the output issues. The regular CLI output is
// tested in the reporter tests
describe('CLI add-rule', function() {
	let pa11yResponse;

	describe('when the `--add-rule` flag is set to an issue code not in the current standard', function() {

		before(async function() {
			pa11yResponse = await runPa11yCli(`${global.mockWebsiteAddress}/contrast`, {
				arguments: [
					'--add-rule', 'Principle1.Guideline1_4.1_4_6',
					'--reporter', 'json'
				]
			});
		});

		it('detects and outputs issues with the specified code', function() {
			assert.isArray(pa11yResponse.json);
			assert.lengthEquals(pa11yResponse.json, 1);
			assert.strictEqual(pa11yResponse.json[0].code, 'WCAG2AA.Principle1.Guideline1_4.1_4_6.G17.Fail');
		});

	});

	describe('when the standard is WCAG2AAA', function() {
		const validRule = 'Principle1.Guideline1_4.1_4_6';
		const invalidRule = 'not-a-real-rule';
		let reference;

		before(async function() {
			reference = await runPa11yCli(`${global.mockWebsiteAddress}/errors`, {
				arguments: [
					'--standard', 'WCAG2AAA',
					'--include-notices', '--include-warnings',
					'--reporter', 'json'
				]
			});
		});

		[validRule, 'Principle1.Guideline1_1.1_1_1'].forEach(rule => {
			it(`preserves the full AAA result when adding ${rule}`, async function() {
				const response = await runPa11yCli(`${global.mockWebsiteAddress}/errors`, {
					arguments: [
						'--standard', 'WCAG2AAA',
						'--add-rule', rule,
						'--include-notices', '--include-warnings',
						'--reporter', 'json'
					]
				});

				assert.lengthEquals(reference.json, 43);
				assert.strictEqual(reference.exitCode, 2);
				assert.strictEqual(response.exitCode, reference.exitCode);
				assert.deepEqual(response.json, reference.json);
			});
		});

		[
			[invalidRule],
			[validRule, invalidRule],
			[invalidRule, validRule]
		].forEach(rules => {
			it(`rejects invalid AAA rules in ${rules.join(', ')}`, async function() {
				const response = await runPa11yCli(`${global.mockWebsiteAddress}/errors`, {
					arguments: [
						'--standard', 'WCAG2AAA',
						...rules.flatMap(rule => ['--add-rule', rule]),
						'--reporter', 'json'
					]
				});

				assert.strictEqual(response.exitCode, 1);
				assert.include(response.stderr, `${invalidRule} is not a valid WCAG 2.1 rule`);
			});
		});
	});

});
