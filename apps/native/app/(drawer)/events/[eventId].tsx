import { buildLegacyParticipantAlertMap } from "@pickup/api/legacy-participant-alerts";
import { getQrLookupValues } from "@pickup/api/wix-qr";
import { useTakeoutConnection } from "@/contexts/takeout-connection-context";
import type {
	CreateLegacyParticipantPayload,
	EventParticipant,
	LegacyEventParticipant,
	LegacyReservedNumber,
	ParticipantAlert,
	UpdateEventParticipantPayload,
} from "@/lib/takeout-api-types";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, BackHandler, ScrollView } from "react-native";

import {
	OfflineQueueNotice,
	EventActionsSheet,
	SyncQueueSheet,
	QrTicketScannerOverlay,
	QuickActionsRow,
	SearchBar,
	DeliveryStats,
} from "@/components/mobile/event";
import { EditParticipantModal } from "@/components/mobile/event/edit-participant-modal";
import { LegacyCreateParticipantModal } from "@/components/mobile/event/legacy-create-participant-modal";
import { ConfirmTakeoutModal } from "@/components/mobile/audit/confirm-takeout-modal";
import { ParticipantListItem, ParticipantListItemPlaceholder } from "@/components/mobile/participant-list-item";
import {
	AppShell,
	Banner,
	Button,
	ScreenContainer,
	Spinner,
} from "@/components/ui";
import { formatDateShort, normalizeDateOnly } from "@/lib/format-date";
import { useTakeoutRealtime } from "@/lib/takeout-realtime";
import { getPendingQueue } from "@/lib/takeout-queue";
import {
	participantStore,
	useParticipantCounts,
	useParticipantEntity,
	useParticipantIds,
} from "@/lib/participant-store";
import {
	isLegacyParticipant,
	type TakeoutParticipant,
	type TakeoutSourceType,
} from "@/lib/takeout-identity";
import {
	loadParticipantSnapshot,
	loadParticipantSourceType,
	persistParticipantSnapshot,
} from "@/lib/storage/participant-repository";
import { getSyncCursor } from "@/lib/storage/takeout-database";
import { CameraView, useCameraPermissions } from "expo-camera";
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, Text, View } from "react-native";
import { Pressable } from "@/lib/primitives";
import { recordTakeoutMetric } from "@/lib/takeout-metrics";
import {
	PARTICIPANT_LIST_FILTERS,
	matchesParticipantListFilter,
	type ParticipantListFilter,
} from "@/lib/participant-list-filter";

const PARTICIPANTS_REFRESH_INTERVAL_MS = 120_000;
const EMPTY_PARTICIPANT_ALERTS: ParticipantAlert[] = [];
const EMPTY_PARTICIPANT_ALERT_MAP: Record<string, ParticipantAlert[]> = {};
const PARTICIPANT_LIST_CONTENT_STYLE = { paddingVertical: 0, backgroundColor: "#ffffff" };
const participantKeyExtractor = (entityKey: string) => entityKey;

type SourceType = TakeoutSourceType;
type DisplayParticipant = TakeoutParticipant;

function normalizeParticipantBirthDate(
	participant: DisplayParticipant,
): DisplayParticipant {
	const normalized = normalizeDateOnly(participant.birthDate);
	if (isLegacyParticipant(participant)) {
		return normalized === participant.birthDate
			? participant
			: { ...participant, birthDate: normalized ?? "" };
	}
	return normalized === participant.birthDate
		? participant
		: { ...participant, birthDate: normalized };
}

const PENDING_QUEUE_KEY = ["takeout-pending-queue"] as const;

type ParticipantRowProps = {
	entityKey: string;
	deviceId: string | null;
	onPrimaryAction: (entityKey: string) => void;
	onEdit: (entityKey: string) => void;
	onDismissConflict: (entityId: string) => void;
};

const ParticipantRow = memo(function ParticipantRow({
	entityKey,
	deviceId,
	onPrimaryAction,
	onEdit,
	onDismissConflict,
}: ParticipantRowProps) {
	recordTakeoutMetric("participant_render");
	const snapshot = useParticipantEntity(entityKey);
	if (!snapshot) {
		recordTakeoutMetric("participant_missing_snapshot");
		return <ParticipantListItemPlaceholder />;
	}
	const item = snapshot.participant;
	const legacyItem = snapshot.sourceType === "legacy_csv" && isLegacyParticipant(item)
		? item
		: null;
	const eventItem = item as EventParticipant;
	const bibNumber = legacyItem?.bibNumber ?? eventItem.bibNumber ?? null;
	const ticketLabel = legacyItem?.modality ?? eventItem.ticketName ?? "Ingresso";
	return (
		<ParticipantListItem
			entityKey={entityKey}
			id={item.id}
			ticketId={snapshot.entityId}
			name={item.name}
			ticketLabel={ticketLabel}
			bibNumber={bibNumber}
			shirtSize={item.shirtSize ?? null}
			isConfirmed={snapshot.authoritativeCheckin}
			isPendingSync={snapshot.syncStatus === "pending" || snapshot.syncStatus === "sending"}
			isConflict={snapshot.syncStatus === "conflict"}
			syncStatus={snapshot.syncStatus}
			lockedByOther={deviceId != null && snapshot.lockDeviceId != null && snapshot.lockDeviceId !== deviceId}
			alerts={[...snapshot.alerts]}
			onPrimaryAction={onPrimaryAction}
			onEdit={onEdit}
			onDismissConflict={onDismissConflict}
		/>
	);
});

const EmptyList = memo(function EmptyList() {
	return (
		<Text
			style={{ color: "#6b7280", textAlign: "center", paddingVertical: 32 }}
		>
			Nenhum participante.
		</Text>
	);
});

const LoadingList = memo(function LoadingList() {
	return (
		<View style={eventStyles.listLoading}>
			<Spinner size="large" />
		</View>
	);
});

export default function EventScreen() {
	const { eventId } = useLocalSearchParams<{ eventId: string }>();
	const navigation = useNavigation();
	const router = useRouter();
	const queryClient = useQueryClient();
	const {
		api,
		isReachable,
		checkReachability,
		baseUrl,
		deviceId,
		accessToken,
	} = useTakeoutConnection();
	useTakeoutRealtime(
		eventId ?? undefined,
		baseUrl,
		deviceId,
		accessToken,
	);

	const [selectedEntityKey, setSelectedEntityKey] = useState<string | null>(null);
	const selectedSnapshot = useParticipantEntity(selectedEntityKey);
	const selectedParticipant = selectedSnapshot?.participant ?? null;
	const [editingParticipant, setEditingParticipant] =
		useState<DisplayParticipant | null>(null);
	const [searchQuery, setSearchQuery] = useState("");
	const [showScrollToTop, setShowScrollToTop] = useState(false);
	const participantListRef = useRef<FlashListRef<string>>(null);
	const [showQrScanner, setShowQrScanner] = useState(false);
	const [showCreateModal, setShowCreateModal] = useState(false);
	const [showEventActions, setShowEventActions] = useState(false);
	const [showSyncQueue, setShowSyncQueue] = useState(false);
	const [listFilter, setListFilter] = useState<ParticipantListFilter>("all");
	const [offlineNoticeVisible, setOfflineNoticeVisible] = useState(false);
	const [permission, requestPermission] = useCameraPermissions();
	const qrScanInFlightRef = useRef(false);

	const eventQuery = useQuery({
		queryKey: ["takeout-events"],
		queryFn: () =>
			api ? api.getEvents() : Promise.reject(new Error("No API")),
		enabled: !!api && isReachable,
	});

	const event = useMemo(
		() => eventQuery.data?.find((e) => e.eventId === eventId) ?? null,
		[eventQuery.data, eventId],
	);
	const [persistedSourceType, setPersistedSourceType] = useState<SourceType | null>(null);
	useEffect(() => {
		if (!eventId) return;
		let cancelled = false;
		void loadParticipantSourceType(eventId).then((value) => {
			if (!cancelled) setPersistedSourceType(value);
		});
		return () => { cancelled = true; };
	}, [eventId]);
	const sourceType: SourceType =
		event
			? event.sourceType === "legacy_csv" ? "legacy_csv" : "json_sync"
			: persistedSourceType ?? "json_sync";

	const participantsQuery = useQuery<DisplayParticipant[]>({
		queryKey: ["takeout-event-participants", eventId],
		queryFn: async () => {
			if (!eventId) throw new Error("No event");
			if (!api || !isReachable) {
				return sourceType === "legacy_csv"
					? loadParticipantSnapshot(eventId, "legacy_csv")
					: loadParticipantSnapshot(eventId, "json_sync");
			}
			const snapshotCursor = await getSyncCursor(eventId);
			const participants = sourceType === "legacy_csv"
				? await api.getLegacyEventParticipants(eventId)
				: await api.getEventParticipants(eventId);
			const normalized = participants.map(normalizeParticipantBirthDate);
			await persistParticipantSnapshot(eventId, sourceType, normalized, snapshotCursor?.lastSeq ?? 0);
			return sourceType === "legacy_csv"
				? loadParticipantSnapshot(eventId, "legacy_csv")
				: loadParticipantSnapshot(eventId, "json_sync");
		},
		enabled: !!eventId && (!!event || !!persistedSourceType || (isReachable && eventQuery.isSuccess)),
		refetchInterval: isReachable ? PARTICIPANTS_REFRESH_INTERVAL_MS : false,
		refetchIntervalInBackground: true,
	});

	const reservedNumbersQuery = useQuery<LegacyReservedNumber[]>({
		queryKey: ["takeout-legacy-reservations", eventId],
		queryFn: () =>
			api && eventId
				? api.getLegacyReservedNumbers(eventId)
				: Promise.reject(new Error("No API")),
		enabled: !!api && !!eventId && isReachable && sourceType === "legacy_csv",
	});
	const reservedNumbers = reservedNumbersQuery.data ?? [];

	const auditQuery = useQuery({
		queryKey: ["takeout-audit", eventId],
		queryFn: () =>
			api && eventId
				? api.getAudit({ eventId })
				: Promise.reject(new Error("No API")),
		enabled: !!api && !!eventId && isReachable,
	});

	const pendingQueueQuery = useQuery({
		queryKey: PENDING_QUEUE_KEY,
		queryFn: getPendingQueue,
		refetchInterval: isReachable ? 5000 : false,
	});

	useEffect(() => {
		if (event?.name) {
			navigation.setOptions({ headerTitle: event.name });
		}
	}, [event?.name, navigation]);

	useEffect(() => {
		if (!showQrScanner) return;
		const sub = BackHandler.addEventListener("hardwareBackPress", () => {
			setShowQrScanner(false);
			return true;
		});
		return () => sub.remove();
	}, [showQrScanner]);

	const participants: DisplayParticipant[] = participantsQuery.data ?? [];
	const participantAlertMap = useMemo<Record<string, ParticipantAlert[]>>(
		() =>
			sourceType === "legacy_csv"
				? buildLegacyParticipantAlertMap(
						participants as LegacyEventParticipant[],
					)
				: EMPTY_PARTICIPANT_ALERT_MAP,
		[participants, sourceType],
	);

	useEffect(() => {
		if (!eventId) return;
		participantStore.hydrate(eventId, sourceType, participants, participantAlertMap);
	}, [eventId, sourceType, participants, participantAlertMap]);
	const participantIds = useParticipantIds(eventId ?? "", sourceType);
	const participantCounts = useParticipantCounts(eventId ?? "", sourceType);
	const filteredParticipantIds = useMemo(() => {
		const searched = participantIds.length === 0
			? participantIds
			: participantStore.searchIds(eventId ?? "", sourceType, searchQuery);
		return listFilter === "all"
			? searched
			: searched.filter((key) => matchesParticipantListFilter(participantStore.get(key), listFilter));
	}, [eventId, sourceType, searchQuery, participantIds, listFilter]);

	const auditStatusByTicket = useMemo(() => {
		const map = new Map<string, string>();
		(auditQuery.data ?? []).forEach((a) => {
			if (!map.has(a.ticket_id)) map.set(a.ticket_id, a.status);
		});
		return map;
	}, [auditQuery.data]);

	useEffect(() => {
		if (!eventId) return;
		for (const item of pendingQueueQuery.data ?? []) {
			if (item.event_id !== eventId) continue;
			const itemSource = item.source_type ?? "json_sync";
			const entityId = itemSource === "legacy_csv" ? (item.participant_id ?? item.ticket_id) : item.ticket_id;
			participantStore.setSyncStatus(eventId, itemSource, entityId, item.status ?? "pending", item.request_id);
		}
	}, [eventId, pendingQueueQuery.data]);

	useEffect(() => {
		if (!auditQuery.data?.length) return;
		if (sourceType === "legacy_csv") return;
		auditStatusByTicket.forEach((status, ticketId) => {
			if (status === "CONFIRMED" || status === "DUPLICATE") {
				participantStore.setAuthoritativeCheckin(eventId ?? "", sourceType, ticketId, true);
			}
		});
	}, [auditQuery.data, auditStatusByTicket, sourceType, eventId]);

	const total = participantCounts.total;
	const confirmed = participantCounts.confirmed;
	const pending = total - confirmed;
	const pendingQueueItems = useMemo(
		() => (pendingQueueQuery.data ?? []).filter((item) => item.event_id === eventId),
		[pendingQueueQuery.data, eventId],
	);

	const onQrScanned = useCallback(
		({ data }: { data: string }) => {
			if (qrScanInFlightRef.current) return;
			qrScanInFlightRef.current = true;
			const code = data.trim();
			const key = getQrLookupValues(code)
				.map((value) => participantStore.searchIds(eventId ?? "", sourceType, value)[0])
				.find((value): value is string => value != null);
			const snapshot = key ? participantStore.get(key) : null;
			const participant = snapshot?.participant;
			setShowQrScanner(false);
			if (!participant) {
				Alert.alert(
					"Ingresso não encontrado",
					"Ingresso não encontrado neste evento.",
				);
				return;
			}
			const isConfirmed = snapshot.authoritativeCheckin;
			if (isConfirmed) {
				setSelectedEntityKey(key ?? null);
				return;
			}
			if (
				deviceId != null &&
				snapshot.lockDeviceId != null &&
				snapshot.lockDeviceId !== deviceId
			) {
				Alert.alert(
					"Em atendimento",
					"Este participante está sendo atendido por outro dispositivo. Aguarde para fazer o check-in.",
				);
				return;
			}
			setSelectedEntityKey(key ?? null);
		},
		[eventId, deviceId, sourceType],
	);

	const offlineNoticeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);

	const handleQueuedOffline = useCallback(() => {
		setOfflineNoticeVisible(true);
		queryClient.invalidateQueries({ queryKey: PENDING_QUEUE_KEY });
		if (offlineNoticeTimeoutRef.current)
			clearTimeout(offlineNoticeTimeoutRef.current);
		offlineNoticeTimeoutRef.current = setTimeout(() => {
			setOfflineNoticeVisible(false);
			offlineNoticeTimeoutRef.current = null;
		}, 3500);
	}, [queryClient]);

	useEffect(() => {
		return () => {
			if (offlineNoticeTimeoutRef.current)
				clearTimeout(offlineNoticeTimeoutRef.current);
		};
	}, []);

	const handleCreateReservation = useCallback(() => {
		if (!isReachable) {
			Alert.alert(
				"Offline",
				"Conecte-se ao desktop para cadastrar participante.",
			);
			return;
		}
		if (reservedNumbers.length === 0) {
			Alert.alert("Sem reservas", "Não há números reservados disponíveis.");
			return;
		}
		setShowCreateModal(true);
	}, [isReachable, reservedNumbers.length]);

	const handleOpenQrScanner = useCallback(() => {
		qrScanInFlightRef.current = false;
		setShowQrScanner(true);
	}, []);

	const createParticipantMutation = useMutation({
		mutationFn: async (payload: CreateLegacyParticipantPayload) => {
			if (!api || !eventId) throw new Error("Sem conexão com a API.");
			return api.postLegacyCreateParticipant(eventId, payload);
		},
		onSuccess: () => {
			setShowCreateModal(false);
			participantsQuery.refetch();
			reservedNumbersQuery.refetch();
		},
		onError: (err) => {
			const message =
				err instanceof Error ? err.message : "Falha ao cadastrar participante.";
			Alert.alert("Erro", message);
		},
	});

	const editParticipantMutation = useMutation({
		mutationFn: async (payload: UpdateEventParticipantPayload) => {
			if (!api || !eventId || !editingParticipant) {
				throw new Error("Sem conexão com a API.");
			}
			return sourceType === "legacy_csv"
				? api.putLegacyEventParticipant(eventId, editingParticipant.id, payload)
				: api.putEventParticipant(eventId, editingParticipant.id, payload);
		},
		onSuccess: (updated) => {
			const normalizedUpdated = normalizeParticipantBirthDate(updated);
			queryClient.setQueryData<DisplayParticipant[]>(
				["takeout-event-participants", eventId],
				(current) =>
					current?.map((item) =>
						item.id === normalizedUpdated.id ? normalizedUpdated : item,
					),
			);
			setEditingParticipant(null);
			Alert.alert("Participante atualizado", "As informações foram salvas.");
		},
		onError: (err) => {
			const message =
				err instanceof Error ? err.message : "Falha ao atualizar participante.";
			Alert.alert(
				"Não foi possível atualizar",
				message.includes("409")
					? "Participante já confirmado não pode ser editado."
					: message,
			);
		},
	});

	const handlePrimaryAction = useCallback((entityKey: string) => {
		if (!participantStore.get(entityKey)) return;
		setSelectedEntityKey(entityKey);
	}, []);

	const handleEdit = useCallback((entityKey: string) => {
		const snapshot = participantStore.get(entityKey);
		if (!snapshot) return;
		if (snapshot.authoritativeCheckin || snapshot.syncStatus === "pending" || snapshot.syncStatus === "sending") {
			Alert.alert(
				"Edição indisponível",
				"Participante já confirmado não pode ser editado.",
			);
			return;
		}
		setEditingParticipant(snapshot.participant);
	}, []);

	const selectedParticipantIsConfirmed = selectedSnapshot?.authoritativeCheckin ?? false;

	const handleDismissConflict = useCallback((ticketId: string) => {
		participantStore.setSyncStatus(eventId ?? "", sourceType, ticketId, "idle", null);
	}, [eventId, sourceType]);

	const handleConfirmed = useCallback(() => {
		setSelectedEntityKey(null);
	}, []);

	const handleConflict = useCallback(
		(ticketId: string) => {
			participantStore.setSyncStatus(eventId ?? "", sourceType, ticketId, "conflict", null);
			auditQuery.refetch();
		},
		[auditQuery, eventId, sourceType],
	);

	const renderItem = useCallback(({ item }: { item: string }) => {
		return (
			<ParticipantRow
				entityKey={item}
				deviceId={deviceId}
				onPrimaryAction={handlePrimaryAction}
				onEdit={handleEdit}
				onDismissConflict={handleDismissConflict}
			/>
		);
	}, [deviceId, handlePrimaryAction, handleEdit, handleDismissConflict]);

	if (!eventId) {
		return (
			<ScreenContainer mode="static">
				<View style={{ padding: 16 }}>
					<Text style={{ color: "#6b7280" }}>Evento não encontrado.</Text>
				</View>
			</ScreenContainer>
		);
	}

	if (showQrScanner) {
		if (!permission) {
			return (
				<ScreenContainer mode="static">
					<View style={{ padding: 16, paddingTop: 24 }}>
						<Text style={{ color: "#6b7280" }}>
							Verificando permissão da câmera...
						</Text>
					</View>
				</ScreenContainer>
			);
		}

		if (!permission.granted) {
			return (
				<ScreenContainer mode="static">
					<View style={{ padding: 16, paddingTop: 24 }}>
						<Text
							style={{ color: "#111827", fontWeight: "500", marginBottom: 8 }}
						>
							Acesso à câmera
						</Text>
						<Text style={{ color: "#6b7280", fontSize: 14, marginBottom: 16 }}>
							Necessário para escanear o QR do ingresso.
						</Text>
						<Button onPress={requestPermission}>Permitir câmera</Button>
						<View style={{ marginTop: 12 }}>
							<Button
								variant="bordered"
								onPress={() => setShowQrScanner(false)}
							>
								Voltar
							</Button>
						</View>
					</View>
				</ScreenContainer>
			);
		}

		return (
			<View style={{ flex: 1, backgroundColor: "black" }}>
				<CameraView
					style={{ flex: 1 }}
					facing="back"
					barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
					onBarcodeScanned={onQrScanned}
				/>
				<QrTicketScannerOverlay onBack={() => setShowQrScanner(false)} />
				<View
					style={{
						position: "absolute",
						bottom: 0,
						left: 0,
						right: 0,
						padding: 16,
						paddingBottom: 32,
					}}
				>
					<Button variant="bordered" onPress={() => setShowQrScanner(false)}>
						Cancelar
					</Button>
				</View>
			</View>
		);
	}

	return (
		<>
			<AppShell active="events">
				<View style={eventStyles.page}>
					<View style={eventStyles.stickySearchArea}>
						<View style={eventStyles.searchRow}>
							<View style={eventStyles.searchField}>
								<SearchBar value={searchQuery} onChange={setSearchQuery} />
							</View>
							<QuickActionsRow onScan={handleOpenQrScanner} />
						</View>
						<Text style={eventStyles.searchHelp}>Busque por nome, CPF ou número de peito.</Text>
					</View>
					<FlashList
						ref={participantListRef}
						style={eventStyles.participantList}
						data={filteredParticipantIds}
						keyExtractor={participantKeyExtractor}
						renderItem={renderItem}
						contentContainerStyle={PARTICIPANT_LIST_CONTENT_STYLE}
						onScroll={(event) => setShowScrollToTop(event.nativeEvent.contentOffset.y > 180)}
						scrollEventThrottle={16}
						ListHeaderComponent={
							<View style={eventStyles.listHeader}>
								<Pressable
						accessibilityRole="button"
						accessibilityLabel="Voltar aos eventos"
						onPress={() => router.push("/(drawer)")}
						style={({ pressed }) => [eventStyles.back, pressed && eventStyles.pressed]}
								>
						<Ionicons name="arrow-back" size={16} color="#64707e" />
						<Text style={eventStyles.backText}>Voltar aos eventos</Text>
					</Pressable>

					{event ? (
							<View style={eventStyles.heading}>
								<View style={eventStyles.headingCopy}>
								<Text style={eventStyles.kicker}>Retirada de kits</Text>
								<Text style={eventStyles.title} numberOfLines={3}>{event.name ?? eventId}</Text>
								{event.startDate ? (
									<View style={eventStyles.description}>
										<Ionicons name="calendar-outline" size={15} color="#64707e" />
										<Text style={eventStyles.descriptionText}>{formatDateShort(event.startDate)}</Text>
									</View>
								) : null}
								</View>
								<View style={eventStyles.headingActions}>
									<Pressable
										style={({ pressed }) => [eventStyles.moreButton, pressed && eventStyles.pressed]}
										onPress={() => setShowEventActions(true)}
										accessibilityRole="button"
										accessibilityLabel="Ações do evento"
									>
										<Ionicons name="ellipsis-horizontal" size={19} color="#64707e" />
									</Pressable>
									<View style={[eventStyles.liveDot, !isReachable && eventStyles.offlineDot]} />
								</View>
							</View>
					) : null}

				{!isReachable ? (
					<Banner
						variant="warn"
						style={eventStyles.offlineBanner}
					>
						<Text style={{ color: "#111827", fontSize: 14, marginBottom: 12 }}>
							Desktop desconectado. Conecte-se para sincronizar dados.
						</Text>
						<View style={{ flexDirection: "row", gap: 8 }}>
							<Button onPress={() => checkReachability()}>
								Tentar novamente
							</Button>
							<Button variant="bordered" onPress={() => router.push("/pair")}>
								Reconectar
							</Button>
						</View>
					</Banner>
				) : null}

				<DeliveryStats
					total={total}
					synchronized={confirmed}
					other={pending}
					style={eventStyles.stats}
				/>

								<OfflineQueueNotice
									visible={offlineNoticeVisible || pendingQueueItems.length > 0}
									count={pendingQueueItems.length}
									onPress={() => setShowSyncQueue(true)}
								/>

								<ScrollView
									horizontal
									style={eventStyles.filtersScroll}
									showsHorizontalScrollIndicator={false}
									contentContainerStyle={eventStyles.filters}
									accessibilityRole="radiogroup"
									accessibilityLabel="Filtrar participantes"
								>
									{PARTICIPANT_LIST_FILTERS.map((filter) => (
										<Pressable
											key={filter.key}
											testID={`participant-filter-${filter.key}`}
											onPress={() => setListFilter(filter.key)}
											style={[eventStyles.filterChip, listFilter === filter.key && eventStyles.filterChipActive]}
											accessibilityRole="button"
											accessibilityState={{ selected: listFilter === filter.key }}
										>
											<Text style={[eventStyles.filterText, listFilter === filter.key && eventStyles.filterTextActive]}>{filter.label}</Text>
										</Pressable>
									))}
								</ScrollView>

				<View style={eventStyles.participantHeading}>
					<Text style={eventStyles.sectionTitle}>Participantes</Text>
					<Text style={eventStyles.sectionMeta}>{filteredParticipantIds.length} encontrados</Text>
				</View>

							</View>
						}
						ListEmptyComponent={participantsQuery.isLoading ? LoadingList : EmptyList}
						keyboardShouldPersistTaps="handled"
					/>
					{showScrollToTop ? (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="Voltar ao topo"
							testID="participant-scroll-to-top"
							onPress={() => participantListRef.current?.scrollToOffset({ offset: 0, animated: true })}
							style={({ pressed }) => [eventStyles.scrollToTopButton, pressed && eventStyles.pressed]}
						>
							<Ionicons name="arrow-up" size={20} color="#ffffff" />
						</Pressable>
					) : null}
				</View>
			</AppShell>

			<ConfirmTakeoutModal
				visible={selectedEntityKey != null}
				participant={selectedParticipant}
				readOnly={selectedParticipantIsConfirmed}
				alerts={selectedSnapshot?.alerts ? [...selectedSnapshot.alerts] : EMPTY_PARTICIPANT_ALERTS}
				sourceType={sourceType}
				eventId={eventId}
				onClose={() => setSelectedEntityKey(null)}
				onConfirmed={handleConfirmed}
				onQueuedOffline={handleQueuedOffline}
				onConflict={handleConflict}
			/>

			<LegacyCreateParticipantModal
				visible={showCreateModal}
				reservations={reservedNumbers}
				submitting={createParticipantMutation.isPending}
				onClose={() => setShowCreateModal(false)}
				onSubmit={(payload) => createParticipantMutation.mutate(payload)}
			/>

			<EditParticipantModal
				visible={!!editingParticipant}
				participant={editingParticipant}
				sourceType={sourceType}
				submitting={editParticipantMutation.isPending}
				onClose={() => setEditingParticipant(null)}
				onSubmit={(payload) => editParticipantMutation.mutate(payload)}
			/>

			<EventActionsSheet
				visible={showEventActions}
				canCreateReservation={sourceType === "legacy_csv" && reservedNumbers.length > 0}
				onClose={() => setShowEventActions(false)}
				onHistory={() => { setShowEventActions(false); router.push(`/(drawer)/audit?eventId=${encodeURIComponent(eventId)}`); }}
				onQueue={() => { setShowEventActions(false); setShowSyncQueue(true); }}
				onCreateReservation={() => { setShowEventActions(false); handleCreateReservation(); }}
			/>
			<SyncQueueSheet
				visible={showSyncQueue}
				items={pendingQueueItems}
				onClose={() => setShowSyncQueue(false)}
			/>
		</>
	);
}

const eventStyles = StyleSheet.create({
	// AppShell reserves space for its mobile navigation, so only the reference
	// screen's visual inset belongs here; adding its 110px footer would double it.
	page: { flex: 1, minHeight: 0, paddingHorizontal: 18, paddingTop: 20, paddingBottom: 18, maxWidth: 940, width: "100%", alignSelf: "center" },
	listHeader: { backgroundColor: "#ffffff" },
	back: { minHeight: 36, paddingVertical: 6, paddingRight: 8, marginBottom: 14, flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
	backText: { color: "#64707e", fontSize: 12, fontWeight: "700" },
	heading: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
	headingActions: { alignItems: "flex-end", gap: 12, paddingTop: 1 },
	moreButton: { width: 40, height: 40, borderRadius: 11, borderWidth: 1, borderColor: "#e0e5ea", alignItems: "center", justifyContent: "center" },
	headingCopy: { flex: 1, minWidth: 0 },
	kicker: { color: "#c93647", fontSize: 11, fontWeight: "800", letterSpacing: 0.6, textTransform: "uppercase" },
	title: { color: "#151a20", fontSize: 26, lineHeight: 31, fontWeight: "800", letterSpacing: -1.4, marginTop: 7 },
	description: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 9 },
	descriptionText: { color: "#64707e", fontSize: 12 },
	liveDot: { width: 9, height: 9, borderRadius: 99, backgroundColor: "#13845c", marginTop: 9 },
	offlineDot: { backgroundColor: "#96600e" },
	offlineBanner: { marginTop: 13 },
	stats: { marginTop: 21 },
	searchArea: { marginTop: 22 },
	stickySearchArea: { paddingBottom: 12, backgroundColor: "#ffffff", zIndex: 1 },
	searchRow: { flexDirection: "row", alignItems: "center", gap: 9 },
	searchField: { flex: 1, minWidth: 0 },
	searchHelp: { color: "#7d8793", fontSize: 11, marginTop: 8 },
	filtersScroll: { marginHorizontal: -18, marginTop: 15 },
	filters: { gap: 7, paddingHorizontal: 18, paddingBottom: 5 },
	filterChip: { minHeight: 39, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: "#dce2e8", backgroundColor: "#ffffff", alignItems: "center", justifyContent: "center" },
	filterChipActive: { borderColor: "#c93647", backgroundColor: "#fff1f3" },
	filterText: { color: "#64707e", fontSize: 11, fontWeight: "700" },
	filterTextActive: { color: "#c93647" },
	listLoading: { minHeight: 220, justifyContent: "center", alignItems: "center", backgroundColor: "#ffffff" },
	participantList: { flex: 1 },
	scrollToTopButton: { position: "absolute", bottom: 20, alignSelf: "center", width: 48, height: 48, borderRadius: 24, backgroundColor: "#c93647", alignItems: "center", justifyContent: "center", elevation: 4 },
	participantHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 22, marginBottom: 13 },
	sectionTitle: { color: "#151a20", fontSize: 15, fontWeight: "800", letterSpacing: -0.3 },
	sectionMeta: { color: "#7d8793", fontSize: 11 },
	pressed: { opacity: 0.7 },
});
