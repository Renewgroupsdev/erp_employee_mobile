#import "RCTDeviceSecurity.h"
#import <CFNetwork/CFNetwork.h>
#import <UIKit/UIKit.h>

/**
 * iOS VPN check: an active VPN adds a tunnel interface
 * (utun / ipsec / ppp / tap / tun) to the system's scoped proxy settings.
 * Fake GPS (simulated location, iOS 15+) is detected in JS via `mocked`.
 */
@implementation RCTDeviceSecurity

+ (NSString *)moduleName
{
  return @"DeviceSecurity";
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeDeviceSecuritySpecJSI>(params);
}

- (void)isVpnActive:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  CFDictionaryRef cfSettings = CFNetworkCopySystemProxySettings();
  if (cfSettings == NULL) {
    resolve(@NO);
    return;
  }

  NSDictionary *settings = (__bridge_transfer NSDictionary *)cfSettings;
  NSDictionary *scoped = settings[@"__SCOPED__"];
  NSArray<NSString *> *markers = @[ @"tap", @"tun", @"ppp", @"ipsec" ];

  BOOL vpn = NO;
  if ([scoped isKindOfClass:[NSDictionary class]]) {
    for (NSString *key in scoped.allKeys) {
      for (NSString *marker in markers) {
        if ([key rangeOfString:marker].location != NSNotFound) {
          vpn = YES;
          break;
        }
      }
      if (vpn) {
        break;
      }
    }
  }
  resolve(@(vpn));
}

- (NSString *)getDeviceId
{
  return UIDevice.currentDevice.identifierForVendor.UUIDString ?: @"";
}

@end
