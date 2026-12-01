import { RequireFeatureFlagLayout } from "@spa/app/layouts/RequireFeatureFlagLayout";
import { RequirePermissionLayout } from "@spa/app/layouts/RequirePermissionLayout";
import { RequireRoleLayout } from "@spa/app/layouts/RequireRoleLayout";
import { withSuspense } from "@spa/app/routes/withSuspense";
import type { RouteObject } from "react-router-dom";

const AnalyticsPage = withSuspense(
	() => import("@uday-tt/front/components/pages/workspace/AnalyticsPage"),
	"AnalyticsPage",
);
const APIKeysPage = withSuspense(
	() =>
		import("@uday-tt/front/components/pages/workspace/developers/APIKeysPage"),
	"APIKeysPage",
);
const CreditsUsagePage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/developers/CreditsUsagePage"
		),
	"CreditsUsagePage",
);
const CostDashboardPage = withSuspense(
	() =>
		import("@uday-tt/front/components/pages/workspace/cost/CostDashboardPage"),
	"CostDashboardPage",
);
const ProvidersPage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/developers/ProvidersPage"
		),
	"ProvidersPage",
);
const SecretsPage = withSuspense(
	() =>
		import("@uday-tt/front/components/pages/workspace/developers/SecretsPage"),
	"SecretsPage",
);
const SandboxPage = withSuspense(
	() =>
		import("@uday-tt/front/components/pages/workspace/developers/SandboxPage"),
	"SandboxPage",
);
const SelfImprovingSkillsPage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/developers/SelfImprovingSkillsPage"
		),
	"SelfImprovingSkillsPage",
);
const MembersPage = withSuspense(
	() => import("@uday-tt/front/components/pages/workspace/MembersPage"),
	"MembersPage",
);
const WorkspaceIdentityProvisioningPage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/WorkspaceIdentityProvisioningPage.js"
		),
	"WorkspaceIdentityProvisioningPage",
);
const ManageSubscriptionPage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/subscription/ManageSubscriptionPage"
		),
	"ManageSubscriptionPage",
);
const SubscriptionPage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/subscription/SubscriptionPage"
		),
	"SubscriptionPage",
);
const WorkspaceSettingsPage = withSuspense(
	() =>
		import("@uday-tt/front/components/pages/workspace/WorkspaceSettingsPage"),
	"WorkspaceSettingsPage",
);
const WorkspaceBrandingPage = withSuspense(
	() =>
		import("@uday-tt/front/components/pages/workspace/WorkspaceBrandingPage"),
	"WorkspaceBrandingPage",
);
const ModelProvidersPage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/model_providers/ModelProvidersPage"
		),
	"ModelProvidersPage",
);
const UsagePage = withSuspense(
	() => import("@uday-tt/front/components/pages/workspace/UsagePage"),
	"UsagePage",
);
const BillingPage = withSuspense(
	() => import("@uday-tt/front/components/pages/workspace/billing/BillingPage"),
	"BillingPage",
);
const GovernancePage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/governance/GovernancePage"
		),
	"GovernancePage",
);
const AnalyticsConsumptionPage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/AnalyticsConsumptionPage"
		),
	"AnalyticsConsumptionPage",
);
const AnalyticsAutomationsPage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/AnalyticsAutomationsPage"
		),
	"AnalyticsAutomationsPage",
);
const NonCreditPricedUsagePage = withSuspense(
	() =>
		import(
			"@uday-tt/front/components/pages/workspace/NonCreditPricedUsagePage"
		),
	"NonCreditPricedUsagePage",
);
const GroupManagerUsagePage = withSuspense(
	() =>
		import("@uday-tt/front/components/pages/workspace/GroupManagerUsagePage"),
	"GroupManagerUsagePage",
);

function PeopleRoute() {
	const { isManager, groupManagement } = useAuth();
	if (!isManager && !hasGroupManagementScope(groupManagement?.read_usage)) {
		return <Custom404 />;
	}
	return (
		<AdminLayout>
			<MembersPage />
		</AdminLayout>
	);
}

function CreditsRoute() {
	const { workspace, subscription, groupManagement } = useAuth();
	if (isManager(workspace)) {
		return (
			<AdminLayout>
				{isCreditPricedPlan(subscription.plan) ? (
					<UsagePage />
				) : (
					<NonCreditPricedUsagePage />
				)}
			</AdminLayout>
		);
	}
	if (!hasGroupManagementScope(groupManagement?.read_usage)) {
		return <Custom404 />;
	}
	return (
		<AdminLayout>
			<GroupManagerUsagePage />
		</AdminLayout>
	);
}

/** Preserve path params when redirecting legacy admin URLs. */
function WorkspaceRedirect({ to, search }: { to: string; search?: string }) {
	const { wId } = useParams();
	const target = `/w/${wId}/${to}${search ?? ""}`;
	return <Navigate to={target} replace />;
}

export const adminRoutes: RouteObject[] = [
	{
		// Accessible to admins and managers.
		element: <RequireRoleLayout requiredRole="manager" />,
		children: [
			{ path: "analytics", element: <AnalyticsPage /> },
			// Fork: consumption analytics deep link.
			{
				path: "analytics/consumption",
				element: <AnalyticsConsumptionPage />,
			},
			// Fork: workspace-wide automations admin.
			{
				path: "automations",
				element: <AnalyticsAutomationsPage />,
			},
			{ path: "governance", element: <GovernancePage /> },
		],
	},
	// Fork: group managers (non-managers holding the group-management scope)
	// reach Members through this gate; managers are admitted unconditionally.
	{ path: "members", element: <PeopleRoute /> },
	// Fork: the credits wallet. Managers see the plan-appropriate usage page,
	// group managers see their groups' usage; /usage is the legacy URL.
	{ path: "credits", element: <CreditsRoute /> },
	{ path: "usage", element: <WorkspaceRedirect to="credits" /> },
	{
		// Admin-only areas.
		element: <RequireRoleLayout requiredRole="admin" />,
		children: [
			{ path: "model-providers", element: <ModelProvidersPage /> },
			{ path: "workspace", element: <WorkspaceSettingsPage /> },
			{ path: "branding", element: <WorkspaceBrandingPage /> },
			// Fork: legacy short URL -> Branding.
			{ path: "brand", element: <WorkspaceRedirect to="branding" /> },
			{ path: "developers/api-keys", element: <APIKeysPage /> },
			{
				path: "developers/credits-usage",
				element: <CreditsUsagePage />,
			},
			{
				path: "developers/providers",
				element: <ProvidersPage />,
			},
			{
				path: "developers/dev-secrets",
				element: <SecretsPage />,
			},
			{
				path: "developers/sandbox",
				element: <SandboxPage />,
			},
			{
				path: "developers/self-improving-skills",
				element: <SelfImprovingSkillsPage />,
			},
			// Operator-only surface: the platform's own bill. Admins of workspaces
			// holding the feature flag, and nobody else.
			{
				element: <RequireFeatureFlagLayout flag="cost_dashboard" />,
				children: [{ path: "cost", element: <CostDashboardPage /> }],
			},
		],
	},
	{
		// Billing areas: accessible to admins and to members holding the billing admin permission.
		element: <RequirePermissionLayout verb="admin" resourceType="billing" />,
		children: [
			{ path: "subscription", element: <SubscriptionPage /> },
			{ path: "billing", element: <BillingPage /> },
		],
	},
	{
		element: <RequirePermissionLayout verb="admin" resourceType="security" />,
		children: [
			{
				path: "identity-and-provisioning",
				element: <WorkspaceIdentityProvisioningPage />,
			},
		],
	},
];

export const adminFullPageRoutes: RouteObject[] = [
	{
		path: "subscription/manage",
		element: <ManageSubscriptionPage />,
	},
];
