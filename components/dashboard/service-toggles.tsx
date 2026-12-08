"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type ServiceName = "dyno" | "plc";
type ServiceStatus = "running" | "stopped";
type Statuses = Record<ServiceName, ServiceStatus>;

const SERVICE_COPY: Record<ServiceName, { title: string; description: string }> = {
  dyno: {
    title: "Dyno simulator",
    description: "Dynamometer torque/RPM test results for the Dyno Test Bench.",
  },
  plc: {
    title: "PLC simulator",
    description: "Station telemetry for Actuator Assembly, Vision Inspection, Final QA.",
  },
};

export function ServiceToggles() {
  const [statuses, setStatuses] = useState<Statuses | null>(null);
  const [pending, setPending] = useState<ServiceName | null>(null);

  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then(setStatuses)
      .catch(() => setStatuses({ dyno: "stopped", plc: "stopped" }));
  }, []);

  async function toggle(name: ServiceName, next: boolean) {
    setPending(name);
    try {
      const res = await fetch(`/api/services/${name}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: next ? "start" : "stop" }),
      });
      const data: { status: ServiceStatus } = await res.json();
      setStatuses((prev) => (prev ? { ...prev, [name]: data.status } : prev));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {(Object.keys(SERVICE_COPY) as ServiceName[]).map((name) => (
        <Card key={name}>
          <CardHeader>
            <CardTitle className="text-base">{SERVICE_COPY[name].title}</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <Label htmlFor={`${name}-toggle`} className="flex-1 font-normal text-muted-foreground">
              {SERVICE_COPY[name].description}
            </Label>
            <Switch
              id={`${name}-toggle`}
              checked={statuses?.[name] === "running"}
              disabled={statuses === null || pending === name}
              onCheckedChange={(checked) => toggle(name, checked)}
            />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
