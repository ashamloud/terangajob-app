---
description: How to compile and build the APK of the application
---

To compile your application into an APK file (to install it on your Android phone), follow these steps:

### 1. Install EAS CLI
The "EAS CLI" is the tool used to build Expo apps. Run this command in your terminal:
```bash
npm install -g eas-cli
```

### 2. Log in to your Expo account
If you don't have one, create it on [expo.dev](https://expo.dev/). Then log in:
```bash
eas login
```

### 3. Initialize the build configuration
Run this command to create the file `eas.json` which contains the build rules:
```bash
eas build:configure
```

### 4. Create an APK profile (Important)
By default, Expo creates a `.aab` file (for Play Store). To get an installable `.apk`, edit the `eas.json` file created and add these lines:
```json
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    },
    ...
  }
}
```

### 5. Launch the build
Run the following command to start the compilation on Expo's servers (this is free for small usage):
```bash
eas build -p android --profile preview
```

### 6. Download and Install
Once the build is finished (this can take 5-10 minutes), the terminal will give you a link to download the `.apk`. You can also find it on your dashboard on [expo.dev](https://expo.dev/).

> [!NOTE]
> Since this is a test APK, your phone might display an "Unknown Application" warning during installation. Click "Install anyway".
