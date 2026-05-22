"use client";

interface Props {
  status: "disconnected" | "qr" | "connecting";
  qrPng: string | null;
  updatedAt: number;
}

export default function QRScreen({ status, qrPng, updatedAt }: Props) {
  const isStale =
    status === "disconnected" &&
    !qrPng &&
    Date.now() / 1000 - updatedAt > 10;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 gap-6 p-8">
      <h1 className="text-2xl font-bold text-gray-800">Conectar número</h1>

      {qrPng ? (
        <>
          <div className="bg-white p-4 rounded-2xl shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrPng} alt="QR WhatsApp" width={280} height={280} />
          </div>
          <div className="flex items-center gap-2">
            {status === "qr" ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                <p className="text-sm text-gray-600">
                  Esperando escaneo...
                </p>
              </>
            ) : (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-pulse" />
                <p className="text-sm text-blue-600">Conectando...</p>
              </>
            )}
          </div>
          <ol className="text-sm text-gray-500 list-decimal list-inside space-y-1">
            <li>Abre WhatsApp en tu teléfono</li>
            <li>Ve a Configuración → Dispositivos vinculados</li>
            <li>Toca "Vincular un dispositivo" y escanea este QR</li>
          </ol>
        </>
      ) : isStale ? (
        <div className="text-center space-y-3">
          <p className="text-red-500 font-medium">
            No se detecta el proceso bot.
          </p>
          <p className="text-sm text-gray-500">
            Ejecuta{" "}
            <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">
              npm run start:bot
            </code>{" "}
            en otra terminal y recarga esta página.
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Esperando al bot...</p>
        </div>
      )}
    </div>
  );
}
