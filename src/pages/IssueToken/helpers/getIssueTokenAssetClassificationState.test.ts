import { getIssueTokenAssetClassificationState } from './getIssueTokenAssetClassificationState';
import { AssetClassificationEnum } from '../types';

describe('getIssueTokenAssetClassificationState', () => {
  it('keeps standard ESDT issuance supported everywhere when regulation is off', () => {
    expect(
      getIssueTokenAssetClassificationState({
        regulatedAsset: false,
        assetClassification: AssetClassificationEnum.rwa,
        hasDrwaRegistry: false,
        hasMrvRegistry: false
      })
    ).toEqual({
      isPolicyBindingRequired: false,
      isRegistrySupported: true,
      notice: 'Issues a standard MultiversX ESDT token.'
    });
  });

  it('blocks RWA classification without DRWA registry support', () => {
    const result = getIssueTokenAssetClassificationState({
      regulatedAsset: true,
      assetClassification: AssetClassificationEnum.rwa,
      hasDrwaRegistry: false,
      hasMrvRegistry: false
    });

    expect(result.isPolicyBindingRequired).toBe(true);
    expect(result.isRegistrySupported).toBe(false);
    expect(result.notice).toContain('DRWA registry support');
  });

  it('blocks MRV classification without MRV registry support', () => {
    const result = getIssueTokenAssetClassificationState({
      regulatedAsset: true,
      assetClassification: AssetClassificationEnum.mrv,
      hasDrwaRegistry: true,
      hasMrvRegistry: false
    });

    expect(result.isPolicyBindingRequired).toBe(true);
    expect(result.isRegistrySupported).toBe(false);
    expect(result.notice).toContain('MRV registry support');
  });

  it('uses DRWA registry support for basket-backed assets', () => {
    const result = getIssueTokenAssetClassificationState({
      regulatedAsset: true,
      assetClassification: AssetClassificationEnum.basket,
      hasDrwaRegistry: true,
      hasMrvRegistry: false
    });

    expect(result.isPolicyBindingRequired).toBe(true);
    expect(result.isRegistrySupported).toBe(true);
    expect(result.notice).toContain('basket composition');
  });
});
