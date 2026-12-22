import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

public final class Firmar {
    public static void main(String[] a) throws Exception {
        char[] clave = a[2].toCharArray();
        KeyStore k = KeyStore.getInstance("PKCS12");
        try (FileInputStream in = new FileInputStream(a[0])) { k.load(in, clave); }
        ApkSigner.SignerConfig s = new ApkSigner.SignerConfig.Builder("HEALTHPRO", (PrivateKey) k.getKey(a[1], clave), List.of((X509Certificate) k.getCertificate(a[1]))).build();
        // alinea los archivos sin comprimir (resources.arsc) a 4 bytes, como exige Android 11+
        new ApkSigner.Builder(List.of(s)).setInputApk(new File(a[3])).setOutputApk(new File(a[4])).setAlignFileSize(true).setMinSdkVersion(26).build().sign();
        ApkVerifier.Result r = new ApkVerifier.Builder(new File(a[4])).setMinCheckedPlatformVersion(26).build().verify();
        if (!r.isVerified()) throw new IllegalStateException("Firma no válida: " + r.getErrors());
        System.out.println("Firma v2 " + r.isVerifiedUsingV2Scheme() + ", v3 " + r.isVerifiedUsingV3Scheme());
    }
}
