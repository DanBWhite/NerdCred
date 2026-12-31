"""NerdCred look for the Cognito sign-in page (managed login). Run with AWS credentials:
   python3 scripts/cognito_branding.py
Dark synthwave colours, neon-blue accent (#2bd4ff), the neon "NC" app icon (app/icon.png) as the logo and favicon.
Safe to re-run: it starts from Cognito's defaults and applies the same changes each time."""
import json, os, boto3

REGION = os.environ.get('AWS_REGION', 'us-east-1')
POOL_STACK = os.environ.get('DATA_STACK', 'nerdcred-data')
HERE = os.path.dirname(os.path.abspath(__file__))
import base64
ICON_PNG = open(os.path.join(HERE, '..', 'app', 'icon.png'), 'rb').read()
# Favicons must be SVG or ICO: wrap the PNG in a tiny SVG
ICON_SVG = ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">'
            f'<image width="512" height="512" href="data:image/png;base64,{base64.b64encode(ICON_PNG).decode()}"/></svg>').encode()

BG, PANEL, LINE, ACCENT, ACCENT_HI, INK, TEXT, MUTED = '07090fff', '0d1120ff', '2a3145ff', '2bd4ffff', '7fe6ffff', '05070eff', 'e6e9f2ff', 'a3abc0ff'


def style(s):
    c, cc, cat = s['components'], s['componentClasses'], s['categories']
    cat['global']['colorSchemeMode'] = 'DARK'
    c['pageBackground']['image']['enabled'] = False
    c['pageBackground']['darkMode']['color'] = BG
    c['form']['darkMode'] = {'backgroundColor': PANEL, 'borderColor': '2bd4ff55'}
    c['form']['borderRadius'] = 14.0
    c['form']['logo'] = {'location': 'CENTER', 'position': 'TOP', 'enabled': True, 'formInclusion': 'IN'}
    c['pageText']['darkMode'] = {'bodyColor': MUTED, 'headingColor': 'ffffffff', 'descriptionColor': MUTED}
    c['primaryButton']['darkMode'] = {
        'defaults': {'backgroundColor': ACCENT, 'textColor': INK}, 'hover': {'backgroundColor': ACCENT_HI, 'textColor': INK},
        'active': {'backgroundColor': ACCENT, 'textColor': INK}, 'disabled': {'backgroundColor': LINE, 'borderColor': LINE}}
    c['secondaryButton']['darkMode'] = {
        'defaults': {'backgroundColor': PANEL, 'borderColor': ACCENT, 'textColor': ACCENT},
        'hover': {'backgroundColor': '13203aff', 'borderColor': ACCENT_HI, 'textColor': ACCENT_HI},
        'active': {'backgroundColor': '13203aff', 'borderColor': ACCENT, 'textColor': ACCENT}}
    cc['input']['darkMode'] = {'defaults': {'backgroundColor': BG, 'borderColor': '3a4256ff'}, 'placeholderColor': '6b748aff'}
    cc['input']['borderRadius'] = 10.0
    cc['buttons']['borderRadius'] = 10.0
    cc['inputLabel']['darkMode'] = {'textColor': TEXT}
    cc['inputDescription']['darkMode'] = {'textColor': MUTED}
    cc['link']['darkMode'] = {'defaults': {'textColor': ACCENT}, 'hover': {'textColor': ACCENT_HI}}
    cc['focusState']['darkMode'] = {'borderColor': ACCENT}
    cc['optionControls']['darkMode']['selected'] = {'backgroundColor': ACCENT, 'foregroundColor': INK}
    cc['divider']['darkMode'] = {'borderColor': LINE}
    return s


ASSETS = [
    {'Category': 'FORM_LOGO', 'ColorMode': 'DARK', 'Extension': 'PNG', 'Bytes': ICON_PNG},
    {'Category': 'FAVICON_SVG', 'ColorMode': 'DARK', 'Extension': 'SVG', 'Bytes': ICON_SVG},
]


def main():
    cf = boto3.client('cloudformation', region_name=REGION)
    cog = boto3.client('cognito-idp', region_name=REGION)
    outs = {o['OutputKey']: o['OutputValue'] for o in cf.describe_stacks(StackName=POOL_STACK)['Stacks'][0]['Outputs']}
    pid = outs['UserPoolId']
    cid = next(c['ClientId'] for c in cog.list_user_pool_clients(UserPoolId=pid, MaxResults=20)['UserPoolClients'] if c['ClientName'] == 'nerdcred-web')
    try:
        bid = cog.describe_managed_login_branding_by_client(UserPoolId=pid, ClientId=cid)['ManagedLoginBranding']['ManagedLoginBrandingId']
    except cog.exceptions.ResourceNotFoundException:
        bid = cog.create_managed_login_branding(UserPoolId=pid, ClientId=cid, UseCognitoProvidedValues=True)['ManagedLoginBranding']['ManagedLoginBrandingId']
    # Start from Cognito's defaults so every run gives the same result
    cog.update_managed_login_branding(UserPoolId=pid, ManagedLoginBrandingId=bid, UseCognitoProvidedValues=True)
    base = cog.describe_managed_login_branding(UserPoolId=pid, ManagedLoginBrandingId=bid, ReturnMergedResources=True)['ManagedLoginBranding']['Settings']
    cog.update_managed_login_branding(UserPoolId=pid, ManagedLoginBrandingId=bid, Settings=style(base), Assets=ASSETS)
    print('Branding applied to', pid, cid)


if __name__ == '__main__':
    main()
