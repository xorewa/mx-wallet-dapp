# MultiversX Lite Wallet DApp

[![Project Status: Not Production Ready](https://img.shields.io/badge/status-not--production--ready-red)](https://github.com/your-repo)

🚧 **Notice: This project is not production-ready.** 🚧

> This repository is currently under development and not recommended for production use. Expect frequent changes and potential instability. Contributions and feedback are welcome, but please use this code at your own risk in a non-production environment.

The **MultiversX Lite Wallet DApp**, built using [React.js](https://reactjs.org/) and [Typescript](https://www.typescriptlang.org/).
It's a basic implementation of [@multiversx/sdk-dapp](https://www.npmjs.com/package/@multiversx/sdk-dapp), providing the basics for MultiversX authentication and transaction signing.

## Requirements

- Node.js version >=18
- Npm version >=10

## Getting Started

The dapp is a client side only project and is built using the [Create React App](https://create-react-app.dev) scripts.

### Installation and running

#### Step 1. Install modules

From a terminal, navigate to the project folder and run:

```bash
yarn  install
```

#### Step 2. Create the main config file

Go to `src/config` folder and edit the `config.sovereign.ts` file.
Create a new `index.ts` file with the contents of `config.sovereign.ts`.

#### Step 3. Running in development mode

In the project folder run:

```bash
yarn  start-sovereign
yarn  start-devnet
yarn  start-testnet
yarn  start-mainnet
```

This will start the React app in development mode, using the configs found in the `vite.config.ts` file.

Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.

You will also see any lint errors in the console.

#### Step 3. Build for testing and production use

A build of the app is necessary to deploy for testing purposes or production use.

To build the project run:

```bash
yarn  build-sovereign
yarn  build-devnet
yarn  build-testnet
yarn  build-mainnet
```

> **NOTE**
> If you want to set the account persistence to `sessionStorage`, you can do so in the `.env` file by configuring the `VITE_APP_PERSIST` variable. This will allow multiple address logins in different tabs but force providing both keystore and password on every sign transaction action from a connected dApp. In the default setting the wallet will only allow one address at a time to be logged in.

### Wallet Architecture

#### Basic user journey

The wallet is a dApp that allows the user to view his account balance and assets, send transactions, and sign transaction requests coming from another dApp.
To achieve these goals, it has public pages and private pages.

1. The user journey starts while not logged in, and accessing the home page (`/`).
2. The user clicks Connect and accesses the `/unlock` page
3. He chooses one of the login options and once done, gets redirected to the `/dashboard`, where he can check his balance and assets
4. From here, he can press the Send button to go to the `/send` page and make a transaction
5. By pressing Close, the journey ends and the user is redirected to `/unlock`

```mermaid
flowchart TB;

	subgraph public
	/unlock
	/
	/ -- [2 Connect] --> /unlock
	end

	subgraph private
	/dashboard -- [4 press Send] --> /send
	end

    id0{Start} -- [1] --> /

	public --> id1([access page and is logged in]) -- [is redirected] --> /dashboard
	/unlock -- [3 Perform login] --> /dashboard
	private -->  id2{End} -- [5 press Close] --> /logout -- [is redirected] --> /unlock

```

#### File login transaction signing

There is a difference in the user journey when the user chooses to login with a file-based provider (pem or keystore). Since the private key is stored in local memory, the user must provide the same file on every page refresh. If the user provides a different file, the login will not succeed. If the user will cancel the re-login pricess he will be logged out and redirected to the `/unlock` page.

```mermaid

flowchart TB;
    id5{Start} -- [user is logged in] --> /dashboard
    /dashboard -- [1 press send] --> /send
    /dashboard --> id4((Refresh page)) -- [1 press send] --> id0{PrivateKeyCheckWrapper}
	id0{PrivateKeyCheckWrapper} -- [2] --> id1([other login]) --> /send
	id0{PrivateKeyCheckWrapper} -- [2] --> id2([pem or keystore login]) --> id3{`PemModal`}
	id3{Pem or KeystoreModal} -- [3 provide same file] --> /send
	id3{Pem or KeystoreModal} -- [provide different file & <br/> retry] --> id3{Pem or KeystoreModal}
	id3{Pem or KeystoreModal} -- [3 cancel login] --> /logout
	/logout -- [4 is redirected] --> /unlock

```

#### Hook flow

The web-wallet allows the user to connect a dApp and sign transactions. The dApp can make several requests to the wallet, called hooks:

- login
- logout
- signTransaction

These requests can be in two ways:

1. The dApp makes a URL redirect to the wallet in the same tab. In this case the web-wallet will redirect back to the dApp after the action is completed.
2. The dApp opens the web wallet in a new tab as a child tab. In this case the web-wallet will send a post message to the parent tab with the result of the action.

The same principles apply to all hooks:

- The dApp sends a request to the wallet
- The wallet validates the request
- If the request is invalid, nothing happens
- If the request is valid, the wallet leads the user to the appropriate page
- The user performs the action
- The wallet sends the result back to the dApp

Below is an example of the login hook flow:

```mermaid
flowchart TB;
    id1{Start} -- [1 dApp redirects to wallet] --> /hook/login?data&callbackUrl -- [2 hook component <br/> gets mounted] --> id2{data validation} -- [3 data is saved in <br/> redux store] --> HookOutcome -- [4 redirect] --> /unlock -- [5 response] --> https//callbackUrl?result
	id2{data validation} -- [3 data is invalid] --> noRedirect
```

With the PostMessageListener, the HookOutcomeComponent is skipped and the user is redirected to appropriate page.

### Installation and running

## Roadmap

See the [open issues](https://github.com/multiversx/mx-template-dapp/issues) for a list of proposed features (and known issues).

## Contributing

Contributions are what makes the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

One can contribute by creating _pull requests_, or by opening _issues_ for discovered bugs or desired features.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Native swap and Guardian service configuration

Wallet uses the released MultiversX swap SDK for native xExchange quotes. The
network-specific GraphQL endpoint can be overridden with
`VITE_APP_DEVNET_SWAP_GRAPHQL_URL`, `VITE_APP_MAINNET_SWAP_GRAPHQL_URL` or
`VITE_APP_TESTNET_SWAP_GRAPHQL_URL`. The selected service must accept the
wallet deployment's NativeAuth origin. A quote is not a transaction submission;
the wallet requires review and explicit signing.

For Guardian registration, configure the matching trusted service's URL and
service identifier using `VITE_APP_{DEVNET,MAINNET,TESTNET}_GUARDIAN_SERVICE_URL`
and `VITE_APP_{DEVNET,MAINNET,TESTNET}_GUARDIAN_SERVICE_ID` for each supported
network. Registration remains unavailable if a service URL is not configured.
For persisted MultiSig boards and passkey records, configure the corresponding
network's `VITE_APP_{DEVNET,MAINNET,TESTNET}_TOOLS_API_URL` to the deployed
Extras Tools API. These settings are deployment inputs, not secrets.

### Passkey SDK for Wallet development

The Passkey provider is pinned to a signed commit of the private xorewa
SDK fork. Local developers need read access to that repository. Wallet CI
uses an owner-authorized Actions secret, `PASSKEY_SDK_SSH_KEY`, whose
matching deploy key has read-only access to that repository only. No credential belongs
in the package manifest, lockfile, or repository source.

Passkey registration and authentication use the selected network's
configured Tools API. Mainnet keeps the upstream availability gate.
The CI browser regression uses a virtual WebAuthn PRF authenticator and
an intercepted verification fixture; it never contacts public networks.

### Asset scope

The wallet displays existing ordinary and regulated assets returned by the
selected network, including NFTv2 holdings. Its issuance forms use only
standard MultiversX token, collection and NFT issuance flows. An explicitly
regulated collection is excluded from the creation picker and rechecked
before minting or granting creation roles. Regulated registration and supply
authorization belong to the originating platform and native protocol, not
this wallet.
